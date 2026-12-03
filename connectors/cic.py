"""Comptes individuels des communes (DGFiP) — fichier global via data.economie.gouv.fr.

Dataset 2025: comptes-individuels-des-communes-fichier-global-2025
API Opendatasoft. Champs perso/achat/charge en milliers d'euros; fperso/mperso en €/hab.
"""
from __future__ import annotations
import urllib.parse
from .base import Report, http_get_json, since_year, write_json, stamp_dir, RAW, NORM, ROOT, now_iso
from .registry import register

# Les millésimes sont parfois regroupés (2023-2024, 2019-2020, 2011-2015).
SUFFIX = {2023: "2023-2024", 2024: "2023-2024", 2019: "2019-2020", 2020: "2019-2020"}
DS = "comptes-individuels-des-communes-fichier-global-{y}"
BASE_T = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/" + DS + "/records"
BASE = BASE_T.format(y=2025)
CITIES = ["PARIS", "LYON", "MARSEILLE", "TOULOUSE", "NANTES", "BORDEAUX", "LILLE", "DIJON", "RENNES", "NICE"]


@register("cic")
def fetch(since: str | None = None) -> Report:
    """--since AAAA : millésime du fichier (défaut 2025)."""
    year = since_year(since, 2025)
    BASE = BASE_T.format(y=SUFFIX.get(year, year))
    day = stamp_dir(RAW, "cic")
    try:
        rows = []
        for name in CITIES:
            q = urllib.parse.urlencode({
                "select": "an,dep,icom,inom,pop1,charge,perso,achat,fperso,mperso,fachat,machat,subv,fsubv",
                "where": f"inom=\'{name}\'",
                "limit": 3,
            })
            # fix quotes
            q = urllib.parse.urlencode({
                "select": "an,dep,icom,inom,pop1,charge,perso,achat,fperso,mperso,fachat,machat,subv,fsubv",
                "where": "inom='" + name + "'",
                "limit": 3,
            })
            d = http_get_json(f"{BASE}?{q}", timeout=60, retries=3)
            rows.extend(d.get("results") or [])
        write_json(day / "sample.json", {"results": rows})
        out = {
            "meta": {"source": f"DGFiP CIC {year}", "url": BASE, "fetched_at": now_iso(), "fiabilite": "vérifié",
                     "note": "perso/achat/charge en K€; fperso en €/hab. Croiser avec OFGL."},
            "communes": [{
                "nom": r["inom"], "dep": r["dep"], "population": r["pop1"],
                "personnel_k€": r.get("perso"), "achats_k€": r.get("achat"), "charges_k€": r.get("charge"),
                "personnel_eur_hab": r.get("fperso"), "personnel_moyenne_strate": r.get("mperso"),
            } for r in rows],
        }
        p = write_json(NORM / "communes" / f"cic_{year}_echantillon.json", out)
        return Report("cic", True, now_iso(), since=str(year), records=len(rows), endpoint=BASE,
                      files=[str(p.relative_to(ROOT))], notes=f"Échantillon grandes villes CIC {year}.")
    except Exception as e:
        hint = " (millésime inexistant ? jeux 2008–2025, certains regroupés)" if "404" in str(e) else ""
        return Report("cic", False, now_iso(), since=str(year), error=str(e) + hint, endpoint=BASE)
