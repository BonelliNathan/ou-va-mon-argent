from __future__ import annotations
import csv, json, ssl, time, urllib.error, urllib.parse, urllib.request
from dataclasses import dataclass, field, asdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

from . import ratelimit as rl

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
NORM = ROOT / "data"
PARIS_TZ_LABEL = "Europe/Paris"

# TLS context that still verifies certificates (default).
CTX = ssl.create_default_context()


@dataclass
class Report:
    source: str
    ok: bool
    fetched_at: str
    since: Optional[str] = None
    files: list[str] = field(default_factory=list)
    records: int = 0
    error: Optional[str] = None
    notes: str = ""
    endpoint: str = ""

    def to_dict(self):
        return asdict(self)


def now_iso() -> str:
    return datetime.now().astimezone().isoformat(timespec="seconds")


CACHE = ROOT / "data" / "raw" / "_http_cache"
DEFAULT_UA = "depenses-etat-connectors/0.2 (+local; research; contact via repo README)"
RETRY_STATUS = {429, 500, 502, 503, 504}


def _cache_path(url: str) -> Path:
    import hashlib
    return CACHE / (hashlib.sha256(url.encode("utf-8")).hexdigest()[:32] + ".bin")


def http_get(url: str, timeout: int = 90, headers: Optional[dict] = None, retries: int = 3,
             backoff: float = 1.5, cache_ttl: int = 0, revalidate: bool = False) -> bytes:
    """GET avec retries exponentiels (429/5xx/erreurs réseau) et cache disque optionnel.

    cache_ttl > 0 : réutilise une réponse de moins de cache_ttl secondes (data/raw/_http_cache/).
    revalidate=True : requête conditionnelle (If-None-Match / If-Modified-Since) sur la copie en cache ;
    un 304 évite de retélécharger (et de consommer le quota).
    Débit par hôte et quotas : voir connectors/ratelimit.py + limits.json.
    Le certificat TLS est toujours vérifié (aucun contournement).
    """
    cp = _cache_path(url)
    if cache_ttl > 0 and cp.exists() and (time.time() - cp.stat().st_mtime) < cache_ttl:
        return cp.read_bytes()
    h = {"User-Agent": DEFAULT_UA}
    if headers:
        h.update(headers)
    meta_p = cp.with_suffix(".meta.json")
    if revalidate and cp.exists() and meta_p.exists():
        m = json.loads(meta_p.read_text(encoding="utf-8"))
        if m.get("etag"):
            h["If-None-Match"] = m["etag"]
        if m.get("last_modified"):
            h["If-Modified-Since"] = m["last_modified"]
    last: Optional[Exception] = None
    for attempt in range(retries + 1):
        try:
            rl.wait(url)
            req = urllib.request.Request(url, headers=h)
            with urllib.request.urlopen(req, timeout=timeout, context=CTX) as resp:
                body = resp.read()
                enc = (resp.headers.get("Content-Encoding") or "").lower()
                rl.observe(url, resp.headers)
                if revalidate:
                    meta_p.parent.mkdir(parents=True, exist_ok=True)
                    meta_p.write_text(json.dumps({"etag": resp.headers.get("ETag"), "last_modified": resp.headers.get("Last-Modified")}), encoding="utf-8")
            # Certains portails (Opendatasoft) renvoient du gzip même sans Accept-Encoding.
            if enc == "gzip" or body[:2] == b"\x1f\x8b":
                import gzip
                body = gzip.decompress(body)
            if cache_ttl > 0 or revalidate:
                cp.parent.mkdir(parents=True, exist_ok=True)
                cp.write_bytes(body)
            return body
        except urllib.error.HTTPError as e:
            last = e
            if e.code == 304 and cp.exists():
                return cp.read_bytes()
            if e.code not in RETRY_STATUS or attempt == retries:
                raise
            ra = e.headers.get("Retry-After") if e.headers else None
            wait = rl.penalize(url, float(ra) if ra and ra.isdigit() else None) if e.code in (429, 503) else backoff * (2 ** attempt)
        except (urllib.error.URLError, TimeoutError, ConnectionError, ssl.SSLError) as e:
            last = e
            if attempt == retries:
                raise
            wait = backoff * (2 ** attempt)
        time.sleep(min(wait, 30))
    raise last  # pragma: no cover


def http_get_bytes(url: str, timeout: int = 90, **kw) -> bytes:
    return http_get(url, timeout=timeout, **kw)


def http_get_json(url: str, timeout: int = 90, **kw) -> Any:
    return json.loads(http_get(url, timeout=timeout, **kw).decode("utf-8"))


def ods_paginate(base: str, params: dict, page_size: int = 100, max_rows: int = 10_000,
                 timeout: int = 90, cache_ttl: int = 0):
    """Itère les résultats d'une API Opendatasoft v2.1 (limit/offset). Max 10 000 via /records."""
    offset = 0
    while offset < max_rows:
        q = dict(params, limit=min(page_size, max_rows - offset), offset=offset)
        d = http_get_json(f"{base}?{urllib.parse.urlencode(q)}", timeout=timeout, cache_ttl=cache_ttl)
        rows = d.get("results") or []
        yield from rows
        if len(rows) < q["limit"]:
            return
        offset += len(rows)


def ods_fetch_all(records_url: str, params: Optional[dict] = None, bulk_threshold: int = 1000,
                  timeout: int = 180, cache_ttl: int = 0) -> list[dict]:
    """Récupère toutes les lignes d'un jeu Opendatasoft en choisissant la voie la moins coûteuse :

    * total <= bulk_threshold : pagination /records (100 lignes par appel, plafond ODS : offset+limit <= 10 000) ;
    * sinon : UN appel /exports/json (aucun plafond de 10 000, un seul appel décompté du quota quotidien).
    `params` accepte where / select / order_by / group_by (mêmes filtres que /records).
    """
    params = dict(params or {})
    probe = http_get_json(f"{records_url}?{urllib.parse.urlencode(dict(params, limit=0))}", timeout=60, retries=3, cache_ttl=cache_ttl)
    total = int(probe.get("total_count") or 0)
    if "group_by" not in params and total <= bulk_threshold:
        return list(ods_paginate(records_url, params, page_size=100, max_rows=max(total, 1), timeout=timeout, cache_ttl=cache_ttl))
    exp = records_url.rsplit("/records", 1)[0] + "/exports/json"
    q = {k: v for k, v in params.items() if k not in ("limit", "offset")}
    return http_get_json(f"{exp}?{urllib.parse.urlencode(q)}", timeout=timeout, retries=3, cache_ttl=cache_ttl)


def datagouv_paginate(url: str, timeout: int = 60, max_pages: int = 200, cache_ttl: int = 0):
    """Itère une API data.gouv paginée (champ next_page) — API v1 ou tabular-api (links.next)."""
    pages = 0
    while url and pages < max_pages:
        d = http_get_json(url, timeout=timeout, cache_ttl=cache_ttl)
        yield from (d.get("data") or [])
        url = d.get("next_page") or (d.get("links") or {}).get("next")
        pages += 1


def since_year(since: Optional[str], default: int) -> int:
    """'2023', '2023-05' ou '2023-05-01' → 2023 ; None → default."""
    if not since:
        return default
    return int(str(since)[:4])


def resources_since(meta: dict, since: Optional[str]) -> list[dict]:
    """Ressources d'un jeu data.gouv modifiées depuis `since` (toutes si since=None)."""
    res = meta.get("resources") or []
    if not since:
        return res
    return [r for r in res if (r.get("last_modified") or r.get("created_at") or "") >= str(since)]


def ods_modified(dataset_url: str) -> Optional[str]:
    """Date ISO de dernière modification des données d'un jeu Opendatasoft (metas.default.data_processed)."""
    d = http_get_json(dataset_url.split("/records")[0].split("/exports")[0], timeout=45, retries=2)
    m = (d.get("metas") or {}).get("default") or {}
    return m.get("data_processed") or m.get("modified")


def unchanged_since(since: Optional[str], modified: Optional[str]) -> bool:
    """True si le jeu n'a pas changé depuis `since` (comparaison ISO sur les 10 premiers caractères)."""
    return bool(since and modified and str(modified)[:10] <= str(since)[:10])


STATE = ROOT / "data" / "raw" / "_state.json"


def last_run(source: str) -> Optional[str]:
    """Date ISO du dernier run OK d'une source (pour --since incrémental)."""
    if not STATE.exists():
        return None
    return (json.loads(STATE.read_text(encoding="utf-8")).get(source) or {}).get("last_ok")


def mark_run(source: str, ok: bool) -> None:
    s = json.loads(STATE.read_text(encoding="utf-8")) if STATE.exists() else {}
    e = s.setdefault(source, {})
    e["last_try"] = now_iso()
    if ok:
        e["last_ok"] = now_iso()[:10]
    STATE.parent.mkdir(parents=True, exist_ok=True)
    STATE.write_text(json.dumps(s, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def write_normalized(stem: Path, rows: list[dict], *, source: str, url: str, fiabilite: str,
                     unite: str = "", annee: Any = None, note: str = "") -> list[Path]:
    """Schéma de sortie commun : <stem>.json = {meta, rows} et <stem>.csv = rows.

    meta : source, url, fetched_at, fiabilite, unite, annee, n, colonnes, note.
    """
    cols: list[str] = []
    for r in rows:
        for k in r:
            if k not in cols:
                cols.append(k)
    meta = {"source": source, "url": url, "fetched_at": now_iso(), "fiabilite": fiabilite,
            "unite": unite, "annee": annee, "n": len(rows), "colonnes": cols, "note": note,
            "schema": "depenses-etat/normalized@1"}
    pj = write_json(stem.with_suffix(".json"), {"meta": meta, "rows": rows})
    pc = write_csv(stem.with_suffix(".csv"), rows, fieldnames=cols or None)
    return [pj, pc]


def write_json(path: Path, obj: Any) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return path


def write_csv(path: Path, rows: list[dict], fieldnames: Optional[list[str]] = None) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    if not rows and not fieldnames:
        path.write_text("", encoding="utf-8")
        return path
    fields = fieldnames or list(rows[0].keys())
    with path.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
        w.writeheader()
        for r in rows:
            w.writerow(r)
    return path


def stamp_dir(base: Path, source: str) -> Path:
    day = datetime.now().astimezone().strftime("%Y-%m-%d")
    p = base / source / day
    p.mkdir(parents=True, exist_ok=True)
    return p


def wayback_snapshot(url: str, timestamp: str = "2025") -> Optional[dict]:
    """Instantané Internet Archive le plus proche (API publique, sans clé). None si aucun."""
    d = http_get_json("https://archive.org/wayback/available?" + urllib.parse.urlencode({"url": url, "timestamp": timestamp}),
                      timeout=45, retries=2, cache_ttl=86400)
    return (d.get("archived_snapshots") or {}).get("closest")


def wayback_get(url: str, timestamp: str = "2025", **kw) -> tuple[bytes, str]:
    """Contenu archivé (id_ = octets d'origine, sans bandeau Wayback). Retourne (octets, url_instantané)."""
    snap = wayback_snapshot(url, timestamp)
    if not snap or not snap.get("available"):
        raise urllib.error.URLError(f"aucun instantané Wayback pour {url}")
    ts = snap["timestamp"]
    snap_url = f"https://web.archive.org/web/{ts}id_/{url}"
    return http_get(snap_url, cache_ttl=30 * 86400, **kw), snap["url"]
