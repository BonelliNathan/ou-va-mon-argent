"""Indicateur robuste d'offre unique par acheteur : marchés ≥ 40 000 €, hors « sans publicité ni mise en concurrence »,
hors marchés subséquents (objet contenant « subséquent »). Évite deux artefacts : micro-achats sous seuil (communes) et lignes
d'exécution d'accords-cadres (centrales d'achat). --since AAAA : année (défaut 2025). Un seul export ODS (aucune pagination)."""
from __future__ import annotations
import json
from collections import defaultdict

from .base import Report, ods_fetch_all, now_iso, since_year, write_json, NORM, ROOT
from .registry import register

API = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/decp-2022-marches-valides/records"
SEUIL = 40_000
SPMC = "Marché passé sans publicité ni mise en concurrence préalable"


@register("decp_offre_unique_robuste")
def fetch(since: str | None = None) -> Report:
    year = since_year(since, 2025)
    try:
        rows = ods_fetch_all(API, {"select": "acheteur_id,offresrecues,montant,procedure,objet",
                                   "where": f"year(datenotification)={year} and offresrecues!='MQ NC'"}, bulk_threshold=0)
        agg = defaultdict(lambda: [0, 0])
        kept = 0
        for r in rows:
            if not str(r.get("offresrecues")).isdigit():
                continue
            if (r.get("montant") or 0) < SEUIL or r.get("procedure") == SPMC or "subséquent" in (r.get("objet") or "").lower() or "subsequent" in (r.get("objet") or "").lower():
                continue
            kept += 1
            a = agg[str(r["acheteur_id"])]
            a[0] += 1
            a[1] += 1 if r["offresrecues"] == "1" else 0
        res = {k: {"n": v[0], "unique": v[1], "taux_pct": round(100 * v[1] / v[0], 1)} for k, v in agg.items() if v[0] >= 20}
        nat = round(100 * sum(v[1] for v in agg.values()) / max(1, sum(v[0] for v in agg.values())), 1)
        p = write_json(NORM / "marches" / f"decp_offre_unique_robuste_{year}.json", {
            "meta": {"annee": year, "fetched_at": now_iso(), "source": "DECP decp-2022-marches-valides", "fiabilite": "vérifié (calcul local)",
                     "definition": f"marchés ≥ {SEUIL} € hors SPMC et hors objets « subséquent » ; acheteurs ≥ 20 marchés retenus",
                     "marches_retenus": kept, "taux_national_pct": nat}, "acheteurs": res})
        return Report("decp_offre_unique_robuste", True, now_iso(), since=str(year), records=len(res), files=[str(p.relative_to(ROOT))], endpoint=API)
    except Exception as e:  # noqa: BLE001
        return Report("decp_offre_unique_robuste", False, now_iso(), since=str(year), error=str(e), endpoint=API)
