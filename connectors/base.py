from __future__ import annotations
import csv, json, ssl, time, urllib.error, urllib.parse, urllib.request
from dataclasses import dataclass, field, asdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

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


def http_get(url: str, timeout: int = 90, headers: Optional[dict] = None) -> bytes:
    h = {"User-Agent": "depenses-etat-connectors/0.1 (+local; research; contact via repo README)"}
    if headers:
        h.update(headers)
    req = urllib.request.Request(url, headers=h)
    with urllib.request.urlopen(req, timeout=timeout, context=CTX) as resp:
        return resp.read()


def http_get_json(url: str, timeout: int = 90) -> Any:
    return json.loads(http_get(url, timeout=timeout).decode("utf-8"))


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
