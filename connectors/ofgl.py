"""OFGL — comptes consolidés des communes (agrégats financiers).

Endpoint: https://data.ofgl.fr/api/explore/v2.1/
Jeu: ofgl-base-communes-consolidee
Licence: Licence Ouverte 2.0
Limite: API Opendatasoft (pagination; agrégations OK). Pas de clé.
Mise à jour: annuelle / semi-annuelle.
"""
from __future__ import annotations
import urllib.parse
from .base import Report, http_get_json, write_json, write_csv, stamp_dir, RAW, NORM, ROOT, now_iso
from .registry import register

BASE = "https://data.ofgl.fr/api/explore/v2.1/catalog/datasets/ofgl-base-communes-consolidee/records"
AGREGATS = [
    "Dépenses de fonctionnement", "Frais de personnel", "Achats et charges externes",
    "Dépenses totales", "Impôts locaux", "Dotation globale de fonctionnement",
    "Subventions aux personnes de droit privé", "Encours de dette",
]
CITIES = [
    "Paris", "Lyon", "Marseille", "Toulouse", "Nantes", "Bordeaux", "Lille",
    "Strasbourg", "Rennes", "Nice", "Montpellier", "Dijon", "Limoges",
]
MAP = {
    "Dépenses de fonctionnement": "dep_fonctionnement",
    "Frais de personnel": "frais_personnel",
    "Achats et charges externes": "achats_charges_ext",
    "Dépenses totales": "dep_totales",
    "Impôts locaux": "impots_locaux",
    "Dotation globale de fonctionnement": "dgf",
    "Subventions aux personnes de droit privé": "subventions_prive",
    "Encours de dette": "dette",
}


@register("ofgl")
def fetch(since: str | None = None) -> Report:
    year = int((since or "2024")[:4]) if since else 2024
    day = stamp_dir(RAW, "ofgl")
    files: list[str] = []
    try:
        q = urllib.parse.urlencode({
            "select": "agregat,count(*) as n,sum(montant) as tot",
            "where": f"year(exer)={year}",
            "group_by": "agregat",
            "limit": 100,
        })
        agg = http_get_json(f"{BASE}?{q}", timeout=120)
        p = write_json(day / f"agregats_{year}.json", {"year": year, "fetched_at": now_iso(), "data": agg})
        files.append(str(p.relative_to(ROOT)))

        by = {}
        sample_results = []
        for city in CITIES:
            for agr_name in AGREGATS:
                q2 = urllib.parse.urlencode({
                    "select": "com_code,com_name,dep_code,ptot,agregat,montant,euros_par_habitant,siren",
                    "where": f"year(exer)={year} and com_name='{city}' and agregat='{agr_name}'",
                    "limit": 5,
                })
                try:
                    part = http_get_json(f"{BASE}?{q2}", timeout=60)
                except Exception:
                    continue
                for r in part.get("results") or []:
                    sample_results.append(r)
                    k = r["com_code"]
                    by.setdefault(k, {"com_code": k, "com_name": r["com_name"], "dep_code": r["dep_code"],
                                       "population": r["ptot"], "siren": r["siren"], "annee": year})
                    key = MAP.get(r["agregat"])
                    if key:
                        by[k][key] = r["montant"]
                        by[k][key + "_eur_hab"] = r["euros_par_habitant"]
        sample = {"results": sample_results}
        p2 = write_json(day / f"sample_villes_{year}.json", sample)
        files.append(str(p2.relative_to(ROOT)))
        rows = sorted(by.values(), key=lambda x: -(x.get("population") or 0))
        meta = {"source": "OFGL ofgl-base-communes-consolidee", "url": BASE, "annee": year,
                "fetched_at": now_iso(), "licence": "Licence Ouverte 2.0", "fiabilite": "vérifié",
                "note": "Agrégats consolidés selon méthodologie OFGL. Frais de personnel ≈ chapitre 012."}
        pn = write_json(NORM / "communes" / f"echantillon_ofgl_{year}.json", {"meta": meta, "communes": rows})
        write_csv(NORM / "communes" / f"echantillon_ofgl_{year}.csv", rows)
        files.append(str(pn.relative_to(ROOT)))

        tot = {r["agregat"]: r for r in (agg.get("results") or [])}
        write_json(NORM / "communes" / f"france_ofgl_{year}.json", {
            "meta": {"source": "OFGL", "annee": year, "fetched_at": now_iso(), "fiabilite": "vérifié", "url": BASE},
            "depenses_fonctionnement": (tot.get("Dépenses de fonctionnement") or {}).get("tot"),
            "frais_personnel": (tot.get("Frais de personnel") or {}).get("tot"),
            "achats_charges_ext": (tot.get("Achats et charges externes") or {}).get("tot"),
            "n_communes": (tot.get("Dépenses de fonctionnement") or {}).get("n"),
        })
        return Report("ofgl", True, now_iso(), since=str(year), files=files, records=len(rows),
                      endpoint=BASE, notes=f"Échantillon {len(rows)} communes + totaux {year}.")
    except Exception as e:
        return Report("ofgl", False, now_iso(), since=str(year), error=str(e), endpoint=BASE)
