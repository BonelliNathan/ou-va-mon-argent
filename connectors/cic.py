"""Comptes individuels des communes (DGFiP) — fichier global via data.economie.gouv.fr.

Dataset 2025: comptes-individuels-des-communes-fichier-global-2025
API Opendatasoft. Champs perso/achat/charge en milliers d'euros; fperso/mperso en €/hab.
"""
from __future__ import annotations
import urllib.parse
from .base import Report, http_get_json, write_json, stamp_dir, RAW, NORM, ROOT, now_iso
from .registry import register

BASE = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/comptes-individuels-des-communes-fichier-global-2025/records"
CITIES = ["PARIS", "LYON", "MARSEILLE", "TOULOUSE", "NANTES", "BORDEAUX", "LILLE", "DIJON", "RENNES", "NICE"]


@register("cic")
def fetch(since: str | None = None) -> Report:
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
            d = http_get_json(f"{BASE}?{q}", timeout=60)
            rows.extend(d.get("results") or [])
        write_json(day / "sample.json", {"results": rows})
        out = {
            "meta": {"source": "DGFiP CIC 2025", "url": BASE, "fetched_at": now_iso(), "fiabilite": "vérifié",
                     "note": "perso/achat/charge en K€; fperso en €/hab. Croiser avec OFGL."},
            "communes": [{
                "nom": r["inom"], "dep": r["dep"], "population": r["pop1"],
                "personnel_k€": r.get("perso"), "achats_k€": r.get("achat"), "charges_k€": r.get("charge"),
                "personnel_eur_hab": r.get("fperso"), "personnel_moyenne_strate": r.get("mperso"),
            } for r in rows],
        }
        p = write_json(NORM / "communes" / "cic_2025_echantillon.json", out)
        return Report("cic", True, now_iso(), records=len(rows), endpoint=BASE,
                      files=[str(p.relative_to(ROOT))], notes="Échantillon grandes villes CIC 2025.")
    except Exception as e:
        return Report("cic", False, now_iso(), error=str(e), endpoint=BASE)
