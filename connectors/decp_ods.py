"""DECP consolidées (schéma 2022) via l'API Opendatasoft de data.economie.gouv.fr — agrégations côté serveur.

Jeu : decp-2022-marches-valides (≈750 000 marchés, 2024–2026 surtout). Licence Ouverte.
Avantage vs fichiers mensuels : filtres/aggrégations serveur (acheteur, titulaire, année) sans télécharger 200 Mo.
Limites : `montant` = valeur estimée/maximale (accords-cadres) → sommes gonflées ; `offresrecues` texte ('MQ NC' = manquant).
--since AAAA : année analysée (défaut 2025).
"""
from __future__ import annotations
import urllib.parse
from collections import defaultdict

from .base import (Report, http_get_json, now_iso, since_year, write_normalized, write_json, NORM, ROOT)
from .registry import register

DS = "decp-2022-marches-valides"
B = f"https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/{DS}"
MIN_MARCHES_ACHETEUR = 50


def _export(**params):
    return http_get_json(f"{B}/exports/json?{urllib.parse.urlencode(params)}", timeout=180, retries=3)


def _names(sirets: list[str]) -> dict[str, str]:
    """Résout SIRET → nom via recherche-entreprises (API publique, sans clé)."""
    out = {}
    for s in sirets:
        s = str(s)
        if not s.isdigit() or len(s) < 9:
            continue
        try:
            d = http_get_json(f"https://recherche-entreprises.api.gouv.fr/search?q={s[:9]}&per_page=1",
                              timeout=20, retries=2, cache_ttl=30 * 86400)
            r = (d.get("results") or [None])[0]
            if r:
                out[s] = r.get("nom_raison_sociale") or r.get("nom_complet") or ""
        except Exception:  # noqa: BLE001
            pass
    return out


@register("decp_ods")
def fetch(since: str | None = None) -> Report:
    year = since_year(since, 2025)
    files: list[str] = []
    w = f"year(datenotification)={year}"
    try:
        offres = _export(select="offresrecues,count(*) as n", where=w, group_by="offresrecues")
        known = [o for o in offres if str(o["offresrecues"]).isdigit()]
        n_known = sum(o["n"] for o in known)
        n_single = sum(o["n"] for o in known if o["offresrecues"] == "1")
        n_total = sum(o["n"] for o in offres)

        all_b = _export(select="acheteur_id,count(*) as n,sum(montant) as montant", where=w, group_by="acheteur_id")
        known_b = _export(select="acheteur_id,count(*) as n", where=w + " and offresrecues!='MQ NC'", group_by="acheteur_id")
        single_b = _export(select="acheteur_id,count(*) as n", where=w + " and offresrecues='1'", group_by="acheteur_id")
        kb = {r["acheteur_id"]: r["n"] for r in known_b}
        sb = {r["acheteur_id"]: r["n"] for r in single_b}
        ach = []
        for r in all_b:
            a = r["acheteur_id"]
            k = kb.get(a, 0)
            if k < MIN_MARCHES_ACHETEUR:
                continue
            ach.append({"acheteur_id": a, "n_marches": r["n"], "n_offres_connues": k,
                        "n_offre_unique": sb.get(a, 0), "taux_offre_unique_pct": round(100 * sb.get(a, 0) / k, 1),
                        "montant_declare_eur": round(r["montant"] or 0, 2)})
        ach.sort(key=lambda x: -x["n_offres_connues"])

        tit = _export(select="titulaire_id_1,count(*) as n,sum(montant) as montant", where=w + " and titulaire_typeidentifiant_1='SIRET'",
                      group_by="titulaire_id_1", order_by="n desc", limit=200)
        tit = [{"titulaire_siret": t["titulaire_id_1"], "n_marches": t["n"], "montant_declare_eur": round(t["montant"] or 0, 2)} for t in tit]

        names = _names([t["titulaire_siret"] for t in tit[:40]] + [a["acheteur_id"] for a in ach[:40]])
        for t in tit:
            t["nom"] = names.get(str(t["titulaire_siret"]), "")
        for a in ach:
            a["nom"] = names.get(str(a["acheteur_id"]), "")

        url = f"{B}/records"
        note_m = "montant = valeur déclarée (max accord-cadre) : ne pas additionner comme une dépense."
        files += [str(p.relative_to(ROOT)) for p in write_normalized(
            NORM / "marches" / f"decp_acheteurs_offre_unique_{year}", ach, source=f"DECP {DS} (data.economie.gouv.fr)",
            url=url, fiabilite="vérifié", unite="nombre / % / €", annee=year,
            note=f"Acheteurs avec ≥{MIN_MARCHES_ACHETEUR} marchés à nombre d'offres connu. {note_m}")]
        files += [str(p.relative_to(ROOT)) for p in write_normalized(
            NORM / "marches" / f"decp_titulaires_recurrents_{year}", tit, source=f"DECP {DS}", url=url,
            fiabilite="vérifié", unite="nombre / €", annee=year, note=f"Top 200 titulaires (1er titulaire, SIRET) par nombre de marchés. {note_m}")]
        p = write_json(NORM / "marches" / f"decp_offres_{year}.json", {
            "meta": {"source": f"DECP {DS}", "url": url, "annee": year, "fetched_at": now_iso(), "fiabilite": "vérifié",
                     "schema": "depenses-etat/normalized@1"},
            "n_marches": n_total, "n_offres_connues": n_known, "n_offre_unique": n_single,
            "taux_offre_unique_pct": round(100 * n_single / max(n_known, 1), 2),
            "distribution": offres})
        files.append(str(p.relative_to(ROOT)))
        return Report("decp_ods", True, now_iso(), since=str(year), files=files, records=n_total, endpoint=url,
                      notes=f"{year}: {n_total} marchés, offre unique {round(100*n_single/max(n_known,1),1)} % ; {len(ach)} acheteurs ≥{MIN_MARCHES_ACHETEUR}.")
    except Exception as e:  # noqa: BLE001
        return Report("decp_ods", False, now_iso(), since=str(year), error=str(e), endpoint=B)
