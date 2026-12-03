"""BOAMP (API ODS publique, /exports) : nombre d'offres reçues et motifs d'attribution directe, marchés SOUS les seuils européens.

Périmètre : avis de résultat (nature_categorise=attribution/standard) des familles
 - MAPA (< 90 k€) : champ structuré `nbOffresRecues` ;
 - FNS (formulaire national simplifié) : pas de champ structuré, mais texte libre « Nombre d'offres reçues : N » par lot, lu par regex
   (couverture partielle, mesurée) ;
JOUE (au-dessus des seuils) est laissé à `ted_offres`. Les titulaires personnes physiques ne sont PAS conservés (données personnelles).
--since AAAA : année de parution (défaut 2025). Un seul appel /exports (quota ODS : 2 M/jour pour ce portail).
"""
from __future__ import annotations
import json
import re
from collections import Counter, defaultdict

from .base import Report, ods_fetch_all, now_iso, since_year, write_json, NORM, ROOT
from .registry import register

API = "https://boamp-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/boamp/records"
RE_OFFRES = re.compile(r"(?i)nombre d.offres re[cç]ues?\s*:\s*(\d+)")
RE_MOTIF = re.compile(r"(?i)(sans publicit[^.\n]{0,160}|article\s+R\.?\s?2122[-\s]?\d[^.\n]{0,100}|droits? exclusifs?[^.\n]{0,100}|urgence imp[ée]rieuse[^.\n]{0,80})")


def counts(fam: str, donnees: str) -> list[int]:
    if fam == "MAPA":
        try:
            v = json.loads(donnees)["MAPA"]["attribution"]["autresInformations"]["nbOffresRecues"]
            return [int(v)] if str(v).isdigit() else []
        except Exception:  # noqa: BLE001
            return []
    return [int(x) for x in RE_OFFRES.findall(donnees)]


@register("boamp_offres")
def fetch(since: str | None = None) -> Report:
    year = since_year(since, 2025)
    try:
        rows = ods_fetch_all(API, {"select": "idweb,famille,nomacheteur,procedure_categorise,dateparution,donnees",
                                   "where": f"year(dateparution)={year} and nature_categorise='attribution/standard' and (famille='MAPA' or famille='FNS')"},
                             bulk_threshold=0)
        fam = defaultdict(lambda: {"avis": 0, "avis_avec_nombre": 0, "lots": 0, "lots_offre_unique": 0})
        proc = defaultdict(lambda: [0, 0])
        buy = defaultdict(lambda: [0, 0])
        motifs = Counter()
        for r in rows:
            f, don = r["famille"], r.get("donnees") or ""
            if not isinstance(don, str):
                don = json.dumps(don, ensure_ascii=False)
            c = counts(f, don)
            F = fam[f]
            F["avis"] += 1
            for m in RE_MOTIF.findall(don):
                motifs[re.sub(r"[\"{}:,\s]+$", "", re.sub(r"\s+", " ", m.strip().lower()))[:120]] += 1
            if not c:
                continue
            F["avis_avec_nombre"] += 1
            u = sum(1 for x in c if x == 1)
            F["lots"] += len(c)
            F["lots_offre_unique"] += u
            p = proc[(f, r.get("procedure_categorise") or "NC")]
            p[0] += len(c); p[1] += u
            b = buy[(r.get("nomacheteur") or "NC").strip()]
            b[0] += len(c); b[1] += u
        for F in fam.values():
            F["couverture_pct"] = round(100 * F["avis_avec_nombre"] / max(1, F["avis"]), 1)
            F["taux_offre_unique_pct"] = round(100 * F["lots_offre_unique"] / max(1, F["lots"]), 1)
        tot_l = sum(F["lots"] for F in fam.values()); tot_u = sum(F["lots_offre_unique"] for F in fam.values())
        out = {
            "meta": {"source": "BOAMP (boamp-datadila.opendatasoft.com, dataset boamp)", "annee": year, "fetched_at": now_iso(),
                     "fiabilite": "vérifié (avis lus via API ODS) ; FNS = lecture de texte libre, couverture partielle",
                     "perimetre": "avis de résultat MAPA et FNS (sous les seuils européens) ; JOUE : voir ted_offres",
                     "avis_lus": len(rows), "taux_offre_unique_pct": round(100 * tot_u / max(1, tot_l), 1), "lots_avec_nombre": tot_l},
            "par_famille": fam,
            "par_procedure": sorted(({"famille": k[0], "procedure": k[1], "lots": v[0], "taux_pct": round(100 * v[1] / v[0], 1)} for k, v in proc.items()),
                                    key=lambda x: -x["lots"]),
            "acheteurs_20_lots_et_plus": sorted(({"acheteur": k, "lots": v[0], "offre_unique": v[1], "taux_pct": round(100 * v[1] / v[0], 1)}
                                                 for k, v in buy.items() if v[0] >= 20), key=lambda x: -x["taux_pct"]),
            "motifs_textes_libres_top": motifs.most_common(15),
        }
        path = write_json(NORM / "marches" / f"boamp_offres_{year}.json", out)
        return Report("boamp_offres", True, now_iso(), since=str(year), records=len(rows), files=[str(path.relative_to(ROOT))], endpoint=API)
    except Exception as e:  # noqa: BLE001
        return Report("boamp_offres", False, now_iso(), since=str(year), error=str(e), endpoint=API)
