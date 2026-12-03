"""Pourquoi certains acheteurs ont un fort taux d'offre unique ? — décomposition par procédure et CPV (DECP via ODS).

Pour l'année analysée (--since AAAA, défaut 2025) :
  1. taux d'offre unique national par procédure ;
  2. pour les acheteurs au taux ≥ 50 % (≥ 50 marchés à offres connues) : part de marchés « sans publicité ni mise en
     concurrence préalable » (SPMC, structurellement ~90 % d'offre unique), top CPV (division 2 chiffres), nature ;
  3. taux « corrigé » = taux d'offre unique hors procédure SPMC (ce que l'acheteur fait quand il met en concurrence).
Un taux élevé n'est pas une preuve d'irrégularité : le motif (marché de niche, urgence, exclusivité technique…) n'est pas dans DECP.
"""
from __future__ import annotations
import urllib.parse
from collections import defaultdict

from .base import Report, http_get_json, now_iso, since_year, write_json, NORM, ROOT
from .registry import register
from .decp_ods import _names

B = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/decp-2022-marches-valides/exports/json?"
SPMC = "Marché passé sans publicité ni mise en concurrence préalable"
SEUIL = 50.0


def _ex(**p):
    return http_get_json(B + urllib.parse.urlencode(p), timeout=180, retries=3, cache_ttl=3600)


@register("decp_pourquoi_unique")
def fetch(since: str | None = None) -> Report:
    year = since_year(since, 2025)
    w = f"year(datenotification)={year}"
    try:
        # 1. par procédure
        proc = defaultdict(lambda: {"total": 0, "connus": 0, "unique": 0})
        for x in _ex(select="procedure,offresrecues,count(*) as n", where=w, group_by="procedure,offresrecues"):
            p = x["procedure"] or "NC"
            proc[p]["total"] += x["n"]
            if str(x["offresrecues"]).isdigit():
                proc[p]["connus"] += x["n"]
                if x["offresrecues"] == "1":
                    proc[p]["unique"] += x["n"]
        par_procedure = sorted(
            [{"procedure": p, **v, "taux_offre_unique_pct": round(100 * v["unique"] / v["connus"], 1) if v["connus"] else None} for p, v in proc.items()],
            key=lambda r: -r["total"])

        # 1bis. qualité : par système source (plateforme) — part de nombres d'offres manquants et taux d'offre unique
        src = defaultdict(lambda: {"total": 0, "connus": 0, "unique": 0})
        for x in _ex(select="source,offresrecues,count(*) as n", where=w, group_by="source,offresrecues"):
            k = x["source"] or "NC"
            src[k]["total"] += x["n"]
            if str(x["offresrecues"]).isdigit():
                src[k]["connus"] += x["n"]
                src[k]["unique"] += x["n"] if x["offresrecues"] == "1" else 0
        par_source = sorted([{"source": k, **v, "offres_manquantes_pct": round(100 * (v["total"] - v["connus"]) / v["total"], 1),
                              "taux_offre_unique_pct": round(100 * v["unique"] / v["connus"], 1) if v["connus"] else None}
                             for k, v in src.items() if v["total"] >= 500], key=lambda r: -r["total"])

        # 2. acheteurs à fort taux
        ach = [r for r in __import__("json").loads((NORM / "marches" / f"decp_acheteurs_offre_unique_{year}.json").read_text(encoding="utf-8"))["rows"]
               if r["taux_offre_unique_pct"] >= SEUIL]
        out = []
        for a in sorted(ach, key=lambda r: -r["n_offre_unique"])[:40]:
            aw = w + f" and acheteur_id='{a['acheteur_id']}'"
            pr = defaultdict(lambda: {"connus": 0, "unique": 0})
            for x in _ex(select="procedure,offresrecues,count(*) as n", where=aw, group_by="procedure,offresrecues"):
                if str(x["offresrecues"]).isdigit():
                    pr[x["procedure"] or "NC"]["connus"] += x["n"]
                    if x["offresrecues"] == "1":
                        pr[x["procedure"] or "NC"]["unique"] += x["n"]
            cpv = defaultdict(int)
            for x in _ex(select="codecpv,count(*) as n", where=aw + " and offresrecues='1'", group_by="codecpv"):
                cpv[(x["codecpv"] or "NC")[:2]] += x["n"]
            tot_k = sum(v["connus"] for v in pr.values())
            tot_u = sum(v["unique"] for v in pr.values())
            sp = pr.get(SPMC, {"connus": 0, "unique": 0})
            hors_k, hors_u = tot_k - sp["connus"], tot_u - sp["unique"]
            top = sorted(cpv.items(), key=lambda kv: -kv[1])[:3]
            out.append({
                "acheteur_id": a["acheteur_id"], "nom": a.get("nom"), "n_connus": tot_k, "n_offre_unique": tot_u,
                "taux_pct": round(100 * tot_u / tot_k, 1) if tot_k else None,
                "part_spmc_pct": round(100 * sp["connus"] / tot_k, 1) if tot_k else None,
                "taux_hors_spmc_pct": round(100 * hors_u / hors_k, 1) if hors_k else None,
                "procedure_dominante": max(pr.items(), key=lambda kv: kv[1]["connus"])[0] if pr else None,
                "top_cpv_division_offre_unique": [{"cpv_div": k, "n": n} for k, n in top],
            })
        noms = _names([a["acheteur_id"] for a in out if not a.get("nom")])
        for a in out:
            a["nom"] = a.get("nom") or noms.get(a["acheteur_id"]) or None
        k_all = sum(v["connus"] for v in proc.values()); u_all = sum(v["unique"] for v in proc.values())
        k_h = k_all - proc[SPMC]["connus"]; u_h = u_all - proc[SPMC]["unique"]
        base = {"taux_national_pct": round(100 * u_all / k_all, 1), "taux_national_hors_spmc_pct": round(100 * u_h / k_h, 1),
                "part_spmc_pct": round(100 * proc[SPMC]["connus"] / k_all, 1)}
        # CPV nationaux (division) : taux d'offre unique par division
        cp = defaultdict(lambda: [0, 0])
        for x in _ex(select="codecpv,offresrecues,count(*) as n", where=w + " and offresrecues!='MQ NC'", group_by="codecpv,offresrecues"):
            if str(x["offresrecues"]).isdigit():
                d = (x["codecpv"] or "NC")[:2]
                cp[d][0] += x["n"]
                cp[d][1] += x["n"] if x["offresrecues"] == "1" else 0
        par_cpv = sorted([{"cpv_div": d, "connus": k, "unique": u, "taux_pct": round(100 * u / k, 1)} for d, (k, u) in cp.items() if k >= 2000],
                         key=lambda r: -r["taux_pct"])
        meta_note = ("SPMC = marché passé sans publicité ni mise en concurrence préalable. Le motif légal (urgence, exclusivité, "
                     "montant < seuil) n'est pas dans DECP. Taux hors SPMC = taux sur les marchés mis en concurrence.")
        p = write_json(NORM / "marches" / f"decp_pourquoi_unique_{year}.json", {
            "meta": {"source": "DECP decp-2022-marches-valides (data.economie.gouv.fr)", "fetched_at": now_iso(), "annee": year,
                     "fiabilite": "vérifié (calcul sur offres connues ; 'MQ NC' exclu)", "note": meta_note, "seuil_fort_taux_pct": SEUIL},
            "reference_nationale": base, "par_procedure": par_procedure, "par_systeme_source": par_source, "acheteurs_fort_taux": out, "cpv_divisions_taux_eleve": par_cpv[:15]})
        return Report("decp_pourquoi_unique", True, now_iso(), since=str(year), records=len(out), files=[str(p.relative_to(ROOT))], endpoint=B)
    except Exception as e:  # noqa: BLE001
        return Report("decp_pourquoi_unique", False, now_iso(), since=str(year), error=str(e), endpoint=B)
