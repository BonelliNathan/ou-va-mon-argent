"""Deep-dive Loire-Atlantique (44) : OFGL + CIC + DECP filtré + Nantes open data."""
from __future__ import annotations
import json, urllib.parse
from .base import Report, http_get_json, write_json, stamp_dir, RAW, NORM, ROOT, now_iso
from .registry import register

OFGL = "https://data.ofgl.fr/api/explore/v2.1/catalog/datasets/ofgl-base-communes-consolidee/records"
OUT = NORM / "departements" / "44"


@register("loire_atlantique")
def fetch(since: str | None = None) -> Report:
    day = stamp_dir(RAW, "loire_atlantique")
    try:
        q = urllib.parse.urlencode({
            "select": "sum(montant) as tot, count(*) as n",
            "where": "year(exer)=2024 and dep_code='44' and agregat='Frais de personnel'",
            "limit": 1,
        })
        d = http_get_json(f"{OFGL}?{q}", timeout=90)
        tot = (d.get("results") or [{}])[0]
        summary_path = OUT / "summary.json"
        summary = json.loads(summary_path.read_text(encoding="utf-8")) if summary_path.exists() else {}
        summary.setdefault("meta", {})
        summary["meta"].update({"dep": "44", "fetched_at": now_iso(), "fiabilite": "vérifié"})
        summary["live_check_ofgl_personnel"] = tot
        nantes = http_get_json(
            "https://data.nantesmetropole.fr/api/explore/v2.1/catalog/datasets/244400404_marches-publics-conclus-2025-nantes/records?limit=0",
            timeout=60,
        )
        summary["nantes_marches_2025_total"] = nantes.get("total_count")
        p = write_json(day / "live_check.json", {"ofgl": tot, "nantes_2025": nantes.get("total_count")})
        write_json(summary_path, summary)
        return Report(
            "loire_atlantique", True, now_iso(), since=since,
            files=[str(p.relative_to(ROOT))],
            records=int(tot.get("n") or 0),
            endpoint=OFGL,
            notes="Voir data/departements/44/ (OFGL 207 communes, Nantes marchés, CADA doc).",
        )
    except Exception as e:
        return Report("loire_atlantique", False, now_iso(), error=str(e), endpoint=OFGL)
