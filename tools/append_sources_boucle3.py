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
    S(id="megalis-delib-saint-carreuc", name="Commune de Saint-Carreuc — délibération DCM2026/063 (devis école, chaises maternelles)", categories=["achats"],
      url="https://data.megalis.bretagne.bzh/OpenData/212202816/Deliberation/2026/1195740/0a4867cf7dfb7f72e10ee4ce2f0c5caaf44cecf72f18854c21453374cf00fa7c.pdf",
      scope="Devis comparés : chaise maternelle 60,83 € HT (Papeterie d'Arvor, retenue) vs 57,45 € HT (Majuscule). Lecture manuelle (la box n'atteint pas l'hôte : TLS EOF).",
      api=False, format="PDF public (portail Mégalis)", test="Lu via l'outil de lecture web ; recopié dans data/prix_unitaires/releves_devis_communes.json.",
      figure="Chaise maternelle 57,45–60,83 € HT (2026).", feeds="data/prix_unitaires/comparatif_mobilier.json", fiabilite="vérifié (recopié du PDF)"),
    S(id="megalis-delib-luitre", name="Commune de Luitré-Dompierre — délibération 2026/071 (12 tables + 30 chaises, 4 devis)", categories=["achats"],
      url="https://data.megalis.bretagne.bzh/OpenData/200084002/Deliberation/2026/1162879/03e9eb5a31017a58e89352af6c4b68de3314c18717f759fb78a853a4faadc8a8.pdf",
      scope="Totaux HT par fournisseur pour un même panier : 5 251,80 à 8 274,30 € (écart de 58 %). Pas de prix unitaire publié.",
      api=False, format="PDF public (portail Mégalis)", test="Lu via l'outil de lecture web.", figure="Panier 12 tables + 30 chaises : 5 251,80 € HT (retenu) à 8 274,30 € HT.",
      feeds="data/prix_unitaires/comparatif_mobilier.json", fiabilite="vérifié (recopié du PDF)"),
    S(id="velizy-bpu-delib", name="Ville de Vélizy-Villacoublay — délibérations avec BPU révisé (mobilier, marché 2020-38)", categories=["achats"],
      url="https://www.velizy-villacoublay.fr/uploads/media/default/0001/17/f271b6b2ef105306c70b7f4f61c34fafd61ecff4.pdf",
      scope="3 délibérations (2023-02-15/39 et /40, 2024-02-07/10) annexant les prix unitaires HT révisés : chaise 24,50 € (2021) → 31,52 € (2024), +28,66 %. Pilote de scraping `bpu_pilote`.",
      api=False, format="PDF public", test="200 ; robots.txt sans restriction ; 25 lignes de prix extraites, cohérence testée.",
      figure="Chaise 24,50 → 30,16 → 31,52 € HT (+28,7 %) ; chaise de restauration 41,53 → 47,73 €.", feeds="data/prix_unitaires/bpu_mobilier_velizy.json",
      licence="Mentions légales : usage personnel/associatif/professionnel, source citée, pas de diffusion commerciale", fiabilite="vérifié (lu dans le PDF)",
      scope_limits="une commune, un titulaire ; prix de bordereau, pas prix payés"),
    S(id="boamp-ods", name="BOAMP — avis de résultat MAPA et FNS (API ODS, /exports)", categories=["achats"], url="https://boamp-datadila.opendatasoft.com/explore/dataset/boamp/",
      scope="Avis de résultat sous les seuils européens (2025 : 9 391). Nombre d'offres : MAPA (champ structuré) et FNS (texte libre, 33 % des avis). Connecteur `boamp_offres`.",
      format="JSON (ODS v2.1, export)", test="200. Offre unique 2025 : 16,8 % (6 064 lots avec nombre d'offres).", feeds="data/marches/boamp_offres_2025.json",
      scope_limits="FNS : lecture de texte libre ; procédure non renseignée ; titulaires personnes physiques non conservés."),
    S(id="ted-api-v3", name="TED — API de recherche v3 (avis d'attribution eForms)", categories=["achats"], url="https://api.ted.europa.eu/v3/notices/search",
      scope="Avis d'attribution européens (France 2025 : 32 783) ; nombre d'offres et motif d'attribution directe pour les avis eForms (16 822). Connecteur `ted_offres`.",
      format="JSON (POST anonyme, limit ≤ 250, fenêtres hebdomadaires)", test="200 sans clé. Offre unique France 2025 : 19,3 % (ouverte 16,9 %, négociée sans publication 87,6 %).",
      figure="GIP Resah : 32,6 % d'offre unique (46 avis TED) contre 72,4 % dans DECP.", feeds="data/marches/ted_offres_fra_2025.json", licence="Réutilisation libre (UE)"),
    S(id="sirene-stock-parquet", name="SIRENE — StockUniteLegale (Parquet, data.gouv.fr)", categories=["achats"], url="https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret/",
      scope="Fichier stock mensuel (722 Mo) lu en local avec DuckDB : noms des acheteurs sans appel API. Connecteur `sirene_bulk`.", format="Parquet",
      test="1 021 SIREN résolus en 0,6 s ; 8 acheteurs sans nom sur 1 042.", feeds="data/marches/noms_siren_bulk.json"),
    S(id="oecp-recensement-2022-wayback", name="OECP — Chiffres du recensement 2022 (PDF, via Internet Archive)", categories=["achats"],
      url="https://web.archive.org/web/2024/https://www.economie.gouv.fr/files/files/directions_services/daj/marches_publics/oecp/recensement/Chiffres-recensement2022.pdf",
      scope="160,3 Md€ de contrats initiaux, 235 629 contrats, PME 60,8 % en nombre / 29,5 % en valeur. La page d'origine est derrière un défi anti-bot (non contourné) ; le PDF 2023 n'est pas archivé.",
      format="PDF (archive)", test="PDF obtenu via Wayback.", feeds="data/marches/oecp_recensement_2019_2022.json", fiabilite="vérifié (copie d'archive)"),
    S(id="decp-robuste", name="DECP — indicateur robuste d'offre unique (calcul local)", categories=["achats"], url=ODS + "decp-2022-marches-valides/",
      scope="Marchés ≥ 40 000 €, hors sans-concurrence, hors « subséquent » (166 571 marchés 2025). Connecteur `decp_offre_unique_robuste`.", format="JSON",
      test="Taux national 19,7 % ; Marseille 19,9 % ; Resah 64,2 %.", feeds="data/marches/decp_offre_unique_robuste_2025.json"),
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

NEW += [
    S(id="jaune-ue-plf2027", name="Jaune budgétaire « Relations financières avec l'Union européenne » — PLF 2027", categories=["ue"],
      url="https://www.assemblee-nationale.fr/dyn/contenu/visualisation/1129751/file/13-Jaune%202027%20-%20Relations%20financi%C3%A8res%20avec%20l%27Union%20europ%C3%A9enne.pdf",
      scope="PSR-UE exécuté 2021–2025, LFI 2026, PLF 2027 ; solde net 2025 ; retours ; soutien UE à l'Ukraine (FEP, Facilité, ERA).", api=False, format="PDF",
      licence="Document parlementaire", test="200 (4 Mo, téléchargement en 2 essais) ; pdftotext lu.",
      figure="PSR-UE : 22,28 Md€ (2024), 22,96 (2025), 28,44 (LFI 2026), 30,91 (PLF 2027) ; solde net 2025 −9,5 Md€ (comptable), −6,4 (Commission).", feeds="data/international/ue_flux_france.json"),
    S(id="senat-736-comptes2025", name="Sénat — rapport n° 736 (2025-2026) sur l'approbation des comptes 2025", categories=["ue", "defense"],
      url="https://www.senat.fr/rap/l25-736-233/l25-736-2331.pdf", scope="Coût France de la Facilité Ukraine, intérêts AMF+, garanties.", api=False, format="PDF", licence="Document parlementaire",
      test="200 ; pdftotext lu.", figure="Facilité Ukraine : 2,9 Md€ pour la France sur 2024-2027 (1,1 Md€ déjà constatés fin 2025) ; AMF+ intérêts 93,1 M€ (2025).", feeds="data/international/ukraine_via_ue.json"),
    S(id="senat-12-engagements-ue", name="Sénat — rapport d'information n° 12 (2025-2026), engagements extrabudgétaires de l'UE", categories=["ue"],
      url="https://www.senat.fr/rap/r25-012/r25-0121.pdf", scope="Garanties et prêts UE à l'Ukraine, ERA, exposition maximale française.", api=False, format="PDF", licence="Document parlementaire",
      test="200 ; pdftotext lu.", figure="Exposition maximale France aux prêts UE 8,7 Md€ (clé 17 %) ; garantie AMF exceptionnelle 638,7 M€ effectifs (plafond légal 1 006 M€).", feeds="data/international/ukraine_via_ue.json"),
    S(id="cdc-psr-ue-2025", name="Cour des comptes — NEB 2025 : prélèvement sur recettes au profit de l'UE", categories=["ue"],
      url="https://www.ccomptes.fr/sites/default/files/2026-04/NEB-2026-Prelevement-sur-recettes-en-faveur-Union-europeenne.pdf", scope="PSR-UE 2025 : 22,96 Md€ ; soutien UE à l'Ukraine.",
      api=False, verified=False, fiabilite="partiel", unverified_reason="TLS EOF depuis la box (PDF non téléchargé) ; chiffres lus via extrait de recherche et recoupés avec le Jaune PLF 2027 et le Sénat n° 736.", format="PDF", licence="Cour des comptes",
      figure="PSR-UE 2025 : 22,96 Md€ (recoupé : 22 962 M€ dans le Jaune)."),
    S(id="eca-sr-2023-28", name="Cour des comptes européenne — rapport spécial 28/2023, marchés publics dans l'UE", categories=["achats"],
      url="https://www.eca.europa.eu/ECAPublications/SR-2023-28/SR-2023-28_FR.pdf", scope="Part des procédures à soumissionnaire unique : 23,5 % (2011) → 41,8 % (2021) ; facteurs explicatifs.",
      api=False, verified=True, fiabilite="partiel", unverified_reason="Lu via extrait de recherche (PDF non téléchargé).", format="PDF", licence="UE", figure="UE : 41,8 % de procédures à soumissionnaire unique en 2021.", feeds="docs/offre-unique-pourquoi.md"),
    S(id="decp-pourquoi-unique", name="DECP 2025 — offre unique par procédure, CPV et plateforme (calcul local)", categories=["achats"],
      url=ODS + "decp-2022-marches-valides/", scope="Connecteur `decp_pourquoi_unique` : taux par procédure, 40 acheteurs ≥ 50 %, qualité par plateforme.",
      format="JSON", test="OK ; 24,6 % national, 20,5 % hors SPMC ; SPMC 89,5 %.", figure="Seuls 5 des 40 acheteurs à fort taux sont expliqués par la procédure sans concurrence.", feeds="data/marches/decp_pourquoi_unique_2025.json"),
    S(id="apd-series-maghreb-afrique", name="APD France 2015–2024 — séries Maghreb et Afrique (calcul local sur DAC2A)", categories=["apd"],
      url="https://sdmx.oecd.org/public/rest/data/OECD.DCD.FSD,DSD_DAC2@DF_DAC2A,1.7/FRA..206.USD.V", scope="Net, dons, prêts, remboursements par pays et agrégats (F, F4, F6).",
      format="JSON/CSV", test="Dérivé de data/international/apd_receveurs_2015_2024.json.", figure="Maghreb (5 pays) cumul net 2015–2024 : 4,6 Md USD ; Afrique (agrégat OCDE) : 31,6 Md USD, pic 2020 (4,27 Md).", feeds="data/international/apd_series_maghreb_afrique.json"),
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
MARK = "\n## Boucle 3 (3 déc. 2026"
if MARK in t:
    t = t[: t.index(MARK)].rstrip("\n") + "\n"
if True:
    L = ["", "## Boucle 3 (3 déc. 2026, 09:23–11:15 Bogotá) — sources ajoutées", "",
         "Connecteurs : `python3 -m connectors check` (tests en direct), `--since AAAA|AAAA-MM-JJ|auto` partout, cache + retries dans `connectors/base.py`.", "",
         "| Source | Connecteur | Fiabilité | Chiffre clé |", "|---|---|---|---|"]
    for s in NEW:
        L.append(f"| [{s['name']}]({s['url']}) | {s['feeds'] or '—'} | {s['fiabilite']} | {s.get('figure') or s['scope']} |")
    L += ["", "Replis sans contournement : `ugap` (site TLS EOF) → DECP UGAP-acheteur ; `oecp` (403) → PLACE État. Voir `docs/challenge-voix-haute.md`.", ""]
    t = t + "\n".join(L)
    # Prochaines étapes (remplace la liste de la passe APD, désormais traitée ailleurs) et journal, de façon idempotente
    a = t.index("## Prochaines étapes"); b = t.index("## Journal des modifications")
    NEXT = """## Prochaines étapes

État au 3 déc. 2026 : voir `docs/feuille-de-route-restante.md` (état du projet en 10 lignes, priorités, actions pour Nathan).

1. **CADA ciblées** (modèle prêt dans `docs/cada-chorus-et-prix-unitaires.md`, rien envoyé) : un marché à offre unique de Marseille, un marché subséquent Resah/UniHA, le motif du choix à Saint-Carreuc. Seule voie pour des prix unitaires hors délibérations.
2. **Clé INSEE gratuite** (inscription sur portail-api.insee.fr, action de Nathan) : facultative, le Parquet SIRENE suffit.
3. **Resah : rapprocher les subséquents de leurs accords-cadres** (7 sur 128 retrouvés dans DECP) ; compléter la liste des centrales d'achat.
4. **Prix unitaires** : élargir par veille de délibérations d'avenants (2 acheteurs sur ~13 examinés donnent des prix unitaires) ; ne rien scraper sur les agrégateurs aux CGU fermées.
5. **OECP 2023** : PDF non archivé ; retenter Wayback plus tard ou passer par CADA.
6. **Relire les chiffres « partiel »** de index.html et retenter l'API CRS de l'OCDE (APD par secteur).
7. **Pas de push** tant que Nathan n'a pas validé (LISEZMOI-push.md).

"""
    t = t[:a] + NEXT + t[b:]
    LINE = "- **2026-12-03 (boucle 3-5)** — API : limiteur par hôte, exports ODS, SIRENE Parquet, TED, BOAMP ; offre unique robuste (Marseille 70→19,9 %, Resah 72→32,7 % hors subséquents) ; pilote de prix unitaires (Vélizy, Saint-Carreuc) et bloc app « Prix unitaires »."
    if LINE not in t:
        c = t.index("\n## Fiches détaillées")
        t = t[:c].rstrip("\n") + "\n" + LINE + "\n" + t[c:]
    md.write_text(t, encoding="utf-8")
print(len(added), "sources ajoutées ;", len(cat["sources"]), "au total")
