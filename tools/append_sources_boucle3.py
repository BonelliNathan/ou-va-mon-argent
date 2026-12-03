#!/usr/bin/env python3
"""Ajoute (idempotent) les sources de la boucle 3 à sources.json et SOURCES.md.

N'appelle PAS tools/embed.py (qui régénérerait index.html depuis des gabarits en retard sur la version actuelle).
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ODS = "https://data.economie.gouv.fr/explore/dataset/"


def S(**kw):
    kw.setdefault("api", True); kw.setdefault("verified", True); kw.setdefault("fiabilite", "vérifié")
    kw.setdefault("verifie_le", "2026-12-03"); kw.setdefault("licence", "Licence Ouverte 2.0")
    for k in ("api_detail", "api_example", "unverified_reason", "history", "update", "format", "feeds", "figure"):
        kw.setdefault(k, "")
    return kw


NEW = [
    S(id="decp-ods-2022", name="DECP consolidées (schéma 2022) via data.economie.gouv.fr — agrégations serveur", categories=["achats"],
      url=ODS + "decp-2022-marches-valides/", scope="~750 000 marchés (2024–2026 surtout) : acheteur, titulaire, procédure, offres reçues, forme de prix. Connecteur `decp_ods`.",
      format="JSON (ODS v2.1, exports + group_by)", test="200. 2025 : 257 683 marchés ; offre unique 24,6 % ; 1 042 acheteurs ≥ 50 marchés.",
      figure="Offre unique 2025 : Réseau des acheteurs hospitaliers 72,4 % (2 266 marchés), Marseille 70,3 % (2 163), Paris 26,9 % (2 353). 46,4 % des marchés à prix « Unitaire » (prix non publiés).",
      feeds="data/marches/decp_*_2025.*", scope_limits="montant = valeur déclarée (accords-cadres) : ne pas additionner."),
    S(id="decp-v3-ods", name="DECP v3 (arrêté 2019) — marchés valides, data.economie.gouv.fr", categories=["achats"],
      url=ODS + "decp-v3-marches-valides/", scope="702 901 marchés 2018–2023. Sert au connecteur `ugap` (UGAP acheteur, SIREN 776056467).",
      format="JSON (ODS)", test="200. UGAP acheteur : 868 marchés / 9,78 Md€ déclarés (v3).",
      figure="UGAP, DECP 2024 : 476 marchés, 24,45 Md€ déclarés (plafonds d'accords-cadres).", feeds="data/marches/ugap_*"),
    S(id="place-etat", name="Marchés publics conclus recensés sur la plateforme des achats de l'État (PLACE)", categories=["achats"],
      url=ODS + "marches-publics-conclus-recenses-sur-la-plateforme-des-achats-de-letat-/", scope="53 604 marchés de l'État, notification 2013–2017. Remplace OECP (403). Connecteur `oecp`.",
      format="JSON (ODS)", test="200. 53 603 marchés ; 2017 : 6 707 marchés, 16,3 Md€.", figure="Part PME 26,8 % (2013), 26,9 % (2014) ; champ vide ensuite.", feeds="data/marches/place_etat_*"),
    S(id="oecp-daj", name="OECP / DAJ — observatoire économique de la commande publique (page)", categories=["achats"],
      url="https://www.economie.gouv.fr/daj/observatoire-economique-commande-publique", scope="Rapports PDF de recensement. HTTP 403 depuis la box.",
      api=False, verified=False, fiabilite="non vérifié", unverified_reason="403 depuis la box ; pas de contournement. Repli : place-etat + decp-ods-2022.", format="PDF"),
    S(id="ugap-site", name="UGAP — site et catalogue", categories=["achats"], url="https://www.ugap.fr/",
      scope="Catalogue, prix : non ouverts (CADA : secret des affaires). TLS EOF depuis la box.", api=False, verified=False, fiabilite="non vérifié",
      unverified_reason="TLS EOF ; repli decp-v3-ods / decp-ods-2022 (marchés de l'UGAP comme acheteur).", format="HTML"),
    S(id="ofgl-personnel-communes", name="OFGL — frais de personnel de toutes les communes (export complet)", categories=["collec"],
      url="https://data.ofgl.fr/explore/dataset/ofgl-base-communes-consolidee/", scope="34 932 communes 2024, masse salariale consolidée. Connecteur `ofgl_communes`.",
      format="JSON export ODS", test="200. 45,33 Md€ ; médiane €/hab 193 (<500 hab) → 868 (≥50 000 hab).",
      figure="Masse salariale communale 2024 : 45,33 Md€ ; Nantes 715,6 €/hab ; Creuse médiane 365 €/hab.", feeds="data/communes/frais_personnel_*"),
    S(id="oecd-dac2a-2015", name="OCDE DAC2A — APD France par receveur, 2015–2024, toutes mesures", categories=["apd"],
      url="https://sdmx.oecd.org/public/rest/data/OECD.DCD.FSD,DSD_DAC2@DF_DAC2A,1.7/FRA..206.USD.V", scope="146 pays, agrégats, organisations multilatérales (CE, FED, IDA, UNRWA…). Connecteur `oecd_apd`.",
      format="CSV SDMX", test="200. Israël : 0 ligne 2015–2024 ; PSE 75,2 M USD (2024) ; CE 3 535 M USD (2024).",
      figure="Commission européenne 1 279 → 3 535 M USD (2015→2024) ; UNRWA 36 M USD (2024) ; FED 287 M USD (2024).", feeds="data/international/apd_*"),
    S(id="bdpm-prix", name="Base de données publique des médicaments — prix des présentations remboursables", categories=["sante"],
      url="https://base-donnees-publique.medicaments.gouv.fr/telechargement", scope="CIS_CIP_bdpm.txt : prix public, taux de remboursement. Connecteur `medicaments_prix`.",
      api=False, format="TSV (UTF-8)", test="200. 13 709 présentations avec prix ; médiane 8,76 € ; 55 > 10 000 €.",
      figure="Prix le plus élevé : Amvuttra 25 mg, 66 596,25 €.", feeds="data/sante/medicaments_prix*", licence="Licence Ouverte (ANSM/CNAM)"),
    S(id="senat-fep-plf2026", name="Sénat — note de présentation PLF 2026, mission Action extérieure de l'État", categories=["ue", "defense"],
      url="https://www.senat.fr/fileadmin/cru-1762483659/Commissions/Finances/2025-2026/PLF_2026/NP/AEE_NP_PLF_2026.pdf",
      scope="Contribution FEP du MEAE (programme 105) : 104,1 M€ en 2025 et 2026 ; plafond FEP 5,7 → 17 Md€.", api=False, format="PDF", licence="Document parlementaire",
      test="200 ; pdftotext : « 104,1 millions d'euros ».", figure="FEP (MEAE, non létal) 104,1 M€ en 2026 ; volet létal porté par le ministère des Armées (non chiffré).", feeds="data/international/fep_ukraine.json"),
    S(id="an-avis-ae-plf2026", name="Assemblée nationale — avis affaires étrangères PLF 2026 (l17b1990)", categories=["ue", "defense"],
      url="https://www.assemblee-nationale.fr/dyn/17/rapports/cion_afetr/l17b1990-ti_rapport-avis.pdf", scope="FEP : 104 M€ en 2025, −40 M€ vs LFI 2024.",
      api=False, format="PDF", licence="Document parlementaire", test="200 ; pdftotext lu.", figure="FEP MEAE : −40 M€ entre LFI 2024 et 2025.", feeds="data/international/fep_ukraine.json"),
    S(id="ue-flux-lanote", name="Flux France↔UE 2024 (La Note, citant jaune PLF 2026 et fichier Commission)", categories=["ue"],
      url="https://lanote.net/articles/france-budget-ue", scope="PSR-UE 22,3 Md€ ; ressources propres 24,3 Md€ ; solde net −7,9 Md€ (comptable) / −5,0 (Commission).",
      api=False, verified=False, fiabilite="partiel", unverified_reason="Source secondaire ; Commission HTTP 429 et budget.gouv.fr 403 depuis la box.", format="HTML",
      figure="France 2024 : PSR-UE 22,3 Md€ ; solde net comptable −7,9 Md€.", feeds="data/international/ue_flux_france.json", licence="n/a (presse)"),
]

# --- sources.json
p = ROOT / "sources.json"
cat = json.loads(p.read_text(encoding="utf-8"))
have = {s["id"] for s in cat["sources"]}
added = [s for s in NEW if s["id"] not in have]
cat["sources"].extend(added)
ids = {c["id"] for c in cat["categories"]}
for cid, label in [("apd", "Aide publique au développement"), ("sante", "Santé / Sécurité sociale"), ("defense", "Défense et Ukraine"), ("ue", "Budget de l'Union européenne"), ("achats", "Achats publics"), ("collec", "Collectivités")]:
    if cid not in ids:
        cat["categories"].append({"id": cid, "label": label})
cat["generated"] = "2026-12-03"
p.write_text(json.dumps(cat, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

# --- SOURCES.md
md = ROOT / "SOURCES.md"
t = md.read_text(encoding="utf-8")
if "## Boucle 3 (3 déc. 2026" not in t:
    L = ["", "## Boucle 3 (3 déc. 2026, 09:23–11:15 Bogotá) — sources ajoutées", "",
         "Connecteurs : `python3 -m connectors check` (tests en direct), `--since AAAA|AAAA-MM-JJ|auto` partout, cache + retries dans `connectors/base.py`.", "",
         "| Source | Connecteur | Fiabilité | Chiffre clé |", "|---|---|---|---|"]
    for s in NEW:
        L.append(f"| [{s['name']}]({s['url']}) | {s['feeds'] or '—'} | {s['fiabilite']} | {s.get('figure') or s['scope']} |")
    L += ["", "Replis sans contournement : `ugap` (site TLS EOF) → DECP UGAP-acheteur ; `oecp` (403) → PLACE État. Voir `docs/challenge-voix-haute.md`.", ""]
    md.write_text(t + "\n".join(L), encoding="utf-8")
print(len(added), "sources ajoutées ;", len(cat["sources"]), "au total")
