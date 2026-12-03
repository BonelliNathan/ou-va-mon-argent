"""CNAM / Ameli — meta Open Damir (pas de dump mensuel integral)."""
from __future__ import annotations
from .base import Report, http_get_json, resources_since, write_json, stamp_dir, RAW, ROOT, now_iso
from .registry import register

DAMIR = "https://www.data.gouv.fr/api/1/datasets/open-damir-base-complete-sur-les-depenses-dassurance-maladie-interregimes/"


@register("ameli")
def fetch(since: str | None = None) -> Report:
    day = stamp_dir(RAW, "ameli")
    try:
        meta = http_get_json(DAMIR, timeout=90, retries=3)
        resources = [{"title": x.get("title"), "format": x.get("format"), "url": x.get("url"), "filesize": x.get("filesize"), "last_modified": x.get("last_modified")} for x in resources_since(meta, since)]
        p = write_json(day / "open_damir_meta.json", {"fetched_at": now_iso(), "page": meta.get("page"), "resources": resources})
        return Report("ameli", True, now_iso(), since=since, files=[str(p.relative_to(ROOT))],
                      records=len(resources), endpoint=DAMIR,
                      notes="Meta Open Damir. Fichiers mensuels trop lourds pour le depot; voir data/sante/.")
    except Exception as e:
        return Report("ameli", False, now_iso(), error=str(e), endpoint=DAMIR)
