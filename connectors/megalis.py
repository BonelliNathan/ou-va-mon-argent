"""Mégalis Bretagne — données essentielles marchés (JSON annuels data.gouv)."""
from __future__ import annotations
from .base import Report, http_get_json, resources_since, write_json, stamp_dir, RAW, ROOT, now_iso
from .registry import register

DATASET = "https://www.data.gouv.fr/api/1/datasets/donnees-essentielles-du-profil-acheteur-megalis-bretagne-schema-arretes-2022/"


@register("megalis")
def fetch(since: str | None = None) -> Report:
    day = stamp_dir(RAW, "megalis")
    try:
        meta = http_get_json(DATASET, timeout=90, retries=3)
        resources = [
            {"title": x.get("title"), "format": x.get("format"), "url": x.get("url"), "filesize": x.get("filesize"), "last_modified": x.get("last_modified")}
            for x in resources_since(meta, since)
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
