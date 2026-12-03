"""Mégalis Bretagne — données essentielles marchés (JSON annuels data.gouv)."""
from __future__ import annotations
import json, urllib.request
from .base import Report, write_json, stamp_dir, RAW, ROOT, now_iso
from .registry import register

DATASET = "https://www.data.gouv.fr/api/1/datasets/donnees-essentielles-du-profil-acheteur-megalis-bretagne-schema-arretes-2022/"


@register("megalis")
def fetch(since: str | None = None) -> Report:
    day = stamp_dir(RAW, "megalis")
    try:
        req = urllib.request.Request(DATASET, headers={"User-Agent": "depenses-etat/0.4"})
        with urllib.request.urlopen(req, timeout=90) as r:
            meta = json.loads(r.read())
        resources = [
            {"title": x.get("title"), "format": x.get("format"), "url": x.get("url"), "filesize": x.get("filesize")}
            for x in (meta.get("resources") or [])
        ]
        p = write_json(day / "dataset_meta.json", {"fetched_at": now_iso(), "resources": resources, "page": meta.get("page")})
        return Report(
            "megalis", True, now_iso(), since=since,
            files=[str(p.relative_to(ROOT))],
            records=len(resources),
            endpoint=DATASET,
            notes="JSON annuels 7–12 Mo sur data.gouv. Sample slim: data/raw/megalis_sample/.",
        )
    except Exception as e:
        return Report("megalis", False, now_iso(), error=str(e), endpoint=DATASET)
