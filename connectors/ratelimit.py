"""Limiteur de débit par hôte, suivi des quotas (en-têtes X-RateLimit-*), AIMD sur 429, parallélisme borné.

Principes (aucun contournement) :
  * on respecte Retry-After et on ralentit l'hôte après un 429 (délai ×1,5, plafonné), puis on le réaccélère lentement ;
  * on lit X-RateLimit-Remaining (Opendatasoft) et on s'arrête proprement sous la réserve configurée ;
  * le parallélisme reste borné par hôte (max_workers).
"""
from __future__ import annotations
import json, os, threading, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlparse

_CFG = json.loads((Path(__file__).with_name("limits.json")).read_text(encoding="utf-8"))
_LOCK = threading.Lock()
_NEXT: dict[str, float] = {}
_INTERVAL: dict[str, float] = {}
_SEM: dict[str, threading.Semaphore] = {}
QUOTA: dict[str, dict] = {}


class QuotaExceeded(RuntimeError):
    pass


def host_of(url: str) -> str:
    return urlparse(url).hostname or "default"


def cfg(host: str) -> dict:
    return {**_CFG.get("default", {}), **_CFG.get(host, {})}


def base_interval(host: str) -> float:
    env = os.environ.get("CONNECTORS_MIN_INTERVAL_" + host.upper().replace(".", "_").replace("-", "_"))
    return float(env) if env else float(cfg(host).get("min_interval_s", 0.2))


_HOURLY = Path(__file__).resolve().parents[1] / "data" / "raw" / "_hourly_calls.json"


def _hourly_check(h: str) -> None:
    """Plafond horaire (max_per_hour) persistant entre exécutions : lève QuotaExceeded au lieu de se faire bloquer."""
    cap = cfg(h).get("max_per_hour")
    if not cap:
        return
    now = time.time()
    try:
        d = json.loads(_HOURLY.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        d = {}
    ts = [t for t in d.get(h, []) if now - t < 3600]
    if len(ts) >= int(cap):
        raise QuotaExceeded(f"{h} : plafond horaire {cap} atteint ; reprendre dans {int(3600 - (now - min(ts)))} s")
    ts.append(now)
    d[h] = ts
    _HOURLY.parent.mkdir(parents=True, exist_ok=True)
    _HOURLY.write_text(json.dumps(d), encoding="utf-8")


def wait(url: str) -> None:
    """Bloque jusqu'à ce que l'hôte autorise la prochaine requête."""
    h = host_of(url)
    with _LOCK:
        _hourly_check(h)
    with _LOCK:
        iv = _INTERVAL.setdefault(h, base_interval(h))
        now = time.monotonic()
        t = max(now, _NEXT.get(h, 0.0))
        _NEXT[h] = t + iv
    if t > now:
        time.sleep(t - now)


def observe(url: str, headers, status: int = 200) -> None:
    """Met à jour quotas et intervalle après une réponse."""
    h = host_of(url)
    rem = headers.get("X-RateLimit-Remaining") if headers else None
    if rem is not None and str(rem).isdigit():
        QUOTA[h] = {"remaining": int(rem), "limit": headers.get("X-RateLimit-Limit"), "reset": headers.get("X-RateLimit-Reset")}
        if int(rem) <= int(cfg(h).get("quota_reserve", 0)):
            raise QuotaExceeded(f"{h} : quota quotidien presque épuisé ({rem} restants, reset {QUOTA[h]['reset']})")
    with _LOCK:  # réaccélération douce vers l'intervalle de base
        b = base_interval(h)
        _INTERVAL[h] = max(b, _INTERVAL.get(h, b) * 0.95)


def penalize(url: str, retry_after: float | None = None) -> float:
    """429/503 : ralentit l'hôte (×1,5, plafond 10 s) et décale la prochaine requête. Retourne l'attente conseillée."""
    h = host_of(url)
    with _LOCK:
        iv = min(10.0, max(_INTERVAL.get(h, base_interval(h)), 0.1) * 1.5)
        _INTERVAL[h] = iv
        w = retry_after if retry_after else iv * 4
        _NEXT[h] = max(_NEXT.get(h, 0.0), time.monotonic() + w)
    return w


def parallel_map(fn, items, url_hint: str, max_workers: int | None = None):
    """map parallèle borné par la config de l'hôte ; l'ordre des résultats est conservé."""
    h = host_of(url_hint)
    n = max_workers or int(cfg(h).get("max_workers", 2))
    if n <= 1:
        return [fn(x) for x in items]
    with ThreadPoolExecutor(max_workers=n) as ex:
        return list(ex.map(fn, items))


def quota_report() -> dict:
    return dict(QUOTA)
