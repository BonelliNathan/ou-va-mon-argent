"""OFGL — frais de personnel (masse salariale, ≈ chapitre 012) de TOUTES les communes, une année.

Endpoint export ODS (pas de limite de 10 000 lignes) :
https://data.ofgl.fr/api/explore/v2.1/catalog/datasets/ofgl-base-communes-consolidee/exports/json
C'est la meilleure approximation ouverte des « salaires publics par commune » : masse salariale
de la commune (pas les salaires individuels, pas les agents de l'État travaillant sur la commune).
--since AAAA : année (défaut 2024). Sortie normalisée data/communes/frais_personnel_communes_<année>.{json,csv}.
"""
from __future__ import annotations
import statistics
import urllib.parse

from .base import Report, http_get_json, now_iso, since_year, write_normalized, write_json, NORM, ROOT
from .registry import register

B = "https://data.ofgl.fr/api/explore/v2.1/catalog/datasets/ofgl-base-communes-consolidee"


@register("ofgl_communes")
def fetch(since: str | None = None) -> Report:
    year = since_year(since, 2024)
    try:
        q = urllib.parse.urlencode({
            "select": "com_code,com_name,dep_code,ptot,montant,euros_par_habitant",
            "where": f"year(exer)={year} and agregat='Frais de personnel'",
        })
        rows = http_get_json(f"{B}/exports/json?{q}", timeout=300, retries=3, cache_ttl=7 * 86400)
        out = [{"com_code": r["com_code"], "commune": r["com_name"], "dep": r["dep_code"], "population": r["ptot"],
                "frais_personnel_eur": round(r["montant"] or 0, 2), "frais_personnel_eur_hab": r["euros_par_habitant"]}
               for r in rows]
        out.sort(key=lambda r: r["com_code"])
        files = write_normalized(NORM / "communes" / f"frais_personnel_communes_{year}", out,
                                 source="OFGL ofgl-base-communes-consolidee", url=f"{B}/records", fiabilite="vérifié",
                                 unite="€ / €/hab", annee=year,
                                 note="Masse salariale communale (frais de personnel). Pas de salaires individuels ni d'agents de l'État.")
        # Synthèse par département + strates de population
        by_dep: dict[str, list] = {}
        for r in out:
            by_dep.setdefault(r["dep"], []).append(r)
        dep_rows = []
        for d, rs in sorted(by_dep.items()):
            vals = [r["frais_personnel_eur_hab"] for r in rs if r["frais_personnel_eur_hab"] is not None]
            dep_rows.append({"dep": d, "n_communes": len(rs), "frais_personnel_md_eur": round(sum(r["frais_personnel_eur"] for r in rs) / 1e9, 4),
                             "eur_hab_mediane": round(statistics.median(vals), 0) if vals else None})
        strates = [(0, 500), (500, 2000), (2000, 10000), (10000, 50000), (50000, 10**9)]
        st = []
        for lo, hi in strates:
            rs = [r for r in out if r["population"] is not None and lo <= r["population"] < hi and r["frais_personnel_eur_hab"] is not None]
            if rs:
                st.append({"strate": f"{lo}–{hi if hi < 10**9 else '+'} hab", "n_communes": len(rs),
                           "eur_hab_mediane": round(statistics.median(r["frais_personnel_eur_hab"] for r in rs), 0),
                           "masse_md_eur": round(sum(r["frais_personnel_eur"] for r in rs) / 1e9, 3)})
        files += write_normalized(NORM / "communes" / f"frais_personnel_departements_{year}", dep_rows,
                                  source="OFGL (agrégé localement)", url=f"{B}/records", fiabilite="vérifié", unite="Md€ / €/hab", annee=year)
        files.append(write_json(NORM / "communes" / f"frais_personnel_strates_{year}.json",
                                {"meta": {"source": "OFGL", "annee": year, "fetched_at": now_iso(), "fiabilite": "vérifié"}, "strates": st,
                                 "total_md_eur": round(sum(r["frais_personnel_eur"] for r in out) / 1e9, 3), "n_communes": len(out)}))
        return Report("ofgl_communes", True, now_iso(), since=str(year), files=[str(p.relative_to(ROOT)) for p in files],
                      records=len(out), endpoint=f"{B}/exports/json",
                      notes=f"{len(out)} communes, masse {round(sum(r['frais_personnel_eur'] for r in out)/1e9,2)} Md€.")
    except Exception as e:  # noqa: BLE001
        return Report("ofgl_communes", False, now_iso(), since=str(year), error=str(e), endpoint=B)
