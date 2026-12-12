#!/usr/bin/env python3
"""Construit app/src/data/retraites.json à partir des fichiers officiels bruts de data/retraites/raw/.

Sources (voir fichiers_bruts dans le JSON pour les URL et empreintes sha256) :
- COR, rapport annuel juin 2026 (XLSX et PDF) ;
- Cour des comptes, « Situation financière et perspectives du système de retraites », février 2025 ;
- Compte général de l'État 2025, note 25 (engagements de retraite de l'État) ;
- OCDE, Pensions at a Glance 2025 (rapport complet et fiches pays) ;
- Robert Shiller (Yale), ie_data.xls : S&P 500 dividendes réinvestis, déflaté par l'IPC américain ;
- data/fiscalite/baremes-2026.json : taux de cotisation retraite déjà utilisés par le simulateur.

Aucun chiffre n'est saisi à la main : tout vient d'un fichier brut. Chaque invariant arrête le script s'il est violé.
Dépendances : openpyxl, pandas, xlrd (lecture du .xls de Shiller), pdftotext (poppler-utils).
"""
from __future__ import annotations

import hashlib
import json
import pathlib
import re
import subprocess
import sys
import zipfile
import io
import datetime as dt

ROOT = pathlib.Path(__file__).resolve().parents[2]
RAW = ROOT / "data" / "retraites" / "raw"
OUT = ROOT / "app" / "src" / "data" / "retraites.json"
sys.path.insert(0, str(ROOT / "data"))
from lib.invariants import InvariantViole  # noqa: E402

import openpyxl  # noqa: E402
import pandas as pd  # noqa: E402

COR_URL = "https://www.cor-retraites.fr/rapports-du-cor/rapport-annuel-cor-juin-2026-evolutions-perspectives-retraites-france"
COR_FILES = "https://www.cor-retraites.fr/sites/default/files"
OECD_PAG = "https://www.oecd.org/en/publications/pensions-at-a-glance-2025_e40274c1-en.html"
OECD_NOTES = "https://www.oecd.org/content/dam/oecd/en/publications/support-materials/2025/11/pensions-at-a-glance-2025_76510fe4/country-notes"

FICHIERS = {
    "cor/RA2026_synthese.xlsx": f"{COR_FILES}/2026-06/Donn%C3%A9es_RA2026_synth%C3%A8se_0.xlsx",
    "cor/RA2026_P2.xlsx": f"{COR_FILES}/2026-06/Donn%C3%A9es_RA2026_P2.xlsx",
    "cor/RA2026_donnees_complementaires.xlsx": f"{COR_FILES}/2026-10/Donn%C3%A9es_compl%C3%A9mentaires.xlsx",
    "cor/RA2026_rapport_complet.pdf": f"{COR_FILES}/2026-07/RA_2026_def_1.pdf",
    "cor/RA2026_synthese.pdf": f"{COR_FILES}/2026-06/Synth%C3%A8se_RA_2026_0.pdf",
    "cdc-2025-02-retraites.pdf": "https://www.ccomptes.fr/sites/default/files/2025-02/20250220-Situation-financiere-et-perspectives-du-systeme-de%20retraites.pdf",
    "etat/compte-general-etat-2025.pdf": "https://www.assemblee-nationale.fr/dyn/contenu/visualisation/1109786/file/Compte%20g%C3%A9n%C3%A9ral%20de%20l%27Etat%202025.pdf",
    "oecd/pensions-at-a-glance-2025.pdf": "https://www.oecd.org/content/dam/oecd/en/publications/reports/2025/11/pensions-at-a-glance-2025_76510fe4/e40274c1-en.pdf",
    "oecd/PAG2025-country-profile-France.pdf": f"{OECD_NOTES}/PAG2025-country-profile-France.pdf",
    "oecd/PAG2025-country-profile-Netherlands.pdf": f"{OECD_NOTES}/PAG2025-country-profile-Netherlands.pdf",
    "oecd/PAG2025-country-profile-Sweden.pdf": f"{OECD_NOTES}/PAG2025-country-profile-Sweden.pdf",
    "oecd/PAG2025-country-profile-Switzerland.pdf": f"{OECD_NOTES}/PAG2025-country-profile-Switzerland.pdf",
    "bourse/shiller_ie_data.xls": "https://shillerdata.com/ (lien « ie_data.xls », jeu de données de Robert Shiller, Yale)",
}


def echouer(nom: str, details: str) -> None:
    raise InvariantViole(f"Invariant violé — {nom} :\n  {details}")


def exiger(condition: bool, nom: str, details: str) -> None:
    if not condition:
        echouer(nom, details)


def proche(a: float, b: float, tol: float) -> bool:
    return abs(a - b) <= tol


# ---------------------------------------------------------------- lecture des fichiers bruts
def sha256(chemin: pathlib.Path) -> str:
    h = hashlib.sha256()
    h.update(chemin.read_bytes())
    return h.hexdigest()


def charger_xlsx(chemin: pathlib.Path):
    try:
        return openpyxl.load_workbook(chemin, read_only=True, data_only=True)
    except ValueError:  # noms définis illisibles par openpyxl : on les retire de la copie en mémoire
        zin = zipfile.ZipFile(chemin)
        tampon = io.BytesIO()
        with zipfile.ZipFile(tampon, "w", zipfile.ZIP_DEFLATED) as zout:
            for it in zin.infolist():
                d = zin.read(it.filename)
                if it.filename == "xl/workbook.xml":
                    d = re.sub(rb"<definedNames>.*?</definedNames>", b"", d, flags=re.S)
                zout.writestr(it, d)
        tampon.seek(0)
        return openpyxl.load_workbook(tampon, read_only=True, data_only=True)


def lignes(chemin: str, feuille: str) -> list[list]:
    wb = charger_xlsx(RAW / chemin)
    return [list(r) for r in wb[feuille].iter_rows(values_only=True)]


def texte_pdf(chemin: str, layout: bool = False) -> str:
    cmd = ["pdftotext"] + (["-layout"] if layout else []) + [str(RAW / chemin), "-"]
    brut = subprocess.run(cmd, capture_output=True, check=True).stdout.decode("utf-8", "replace")
    if layout:
        return brut
    return re.sub(r"\s+", " ", brut.replace("\u00a0", " ").replace("\u202f", " "))


def chercher(motif: str, texte: str, nom: str) -> re.Match:
    m = re.search(motif, texte)
    exiger(m is not None, f"phrase source introuvable : {nom}", f"motif {motif!r}")
    return m


def nombre_fr(s: str) -> float:
    return float(s.replace(" ", "").replace(",", "."))


def est_annee(c) -> bool:
    return isinstance(c, (int, float)) and not isinstance(c, bool) and float(c).is_integer() and 1990 <= c <= 2100


def en_ligne_entete(rows: list[list], avant: int) -> int:
    """Index de la ligne d'en-tête (années) la plus proche au-dessus de la ligne avant."""
    for i in range(avant, -1, -1):
        annees = [c for c in rows[i] if est_annee(c)]
        if len(annees) > 20:
            return i
    echouer("en-tête d'années introuvable", f"avant la ligne {avant}")
    return -1


def serie_ligne(rows: list[list], i: int, i_entete: int | None = None) -> dict[int, float]:
    h = rows[en_ligne_entete(rows, i) if i_entete is None else i_entete]
    return {int(h[j]): rows[i][j] for j in range(min(len(h), len(rows[i])))
            if est_annee(h[j]) and isinstance(rows[i][j], (int, float))}


def serie_bloc(rows: list[list], libelle: str) -> tuple[dict[int, float], dict[int, float]]:
    """Série observée et série du scénario de référence d'un bloc COR dont la 2e colonne commence par libelle."""
    i = next(k for k, r in enumerate(rows) if isinstance(r[1], str) and r[1].startswith(libelle))
    obs = serie_ligne(rows, i)
    k = next(k for k in range(i + 1, i + 14) if rows[k][2] == "Sc. Ref")
    return obs, serie_ligne(rows, k, en_ligne_entete(rows, i))


def fusion_obs_ref(obs: dict[int, float], ref: dict[int, float]) -> tuple[list[int], dict[int, float], int]:
    derniere_obs = max(obs)
    serie = dict(obs)
    for a, v in ref.items():
        if a > derniere_obs:
            serie[a] = v
    annees = sorted(serie)
    exiger(annees == list(range(annees[0], annees[-1] + 1)), "années strictement croissantes sans trou", str(annees[:3]))
    return annees, serie, derniere_obs


# ---------------------------------------------------------------- COR
def construire_cor() -> dict:
    rapport = texte_pdf("cor/RA2026_rapport_complet.pdf")
    synthese_txt = texte_pdf("cor/RA2026_synthese.pdf")

    m = chercher(r"dépenses brutes du système de retraite s.élèvent à (\d+,\d) milliards d.euros \(Md€\), soit (\d+,\d) % du PIB", rapport, "poids 2025")
    depenses_md, pct_pib = nombre_fr(m.group(1)), nombre_fr(m.group(2))
    m = chercher(r"représentent (\d+,\d) % du PIB et (\d+,\d) % des dépenses publiques en 2025", rapport, "24,3 %")
    exiger(nombre_fr(m.group(1)) == pct_pib, "14,1 % du PIB identique dans deux phrases", m.group(0))
    pct_dep_pub = nombre_fr(m.group(2))

    # recoupement avec les XLSX
    syn = lignes("cor/RA2026_synthese.xlsx", "Solde dépenses ressources")
    dep = serie_ligne(syn, 4)
    res = serie_ligne(syn, 5)
    sol = serie_ligne(syn, 6)
    exiger(syn[4][1] == "Dépenses" and syn[5][1] == "Ressources" and syn[6][1] == "Solde", "lignes dépenses, ressources, solde", str([syn[i][1] for i in (4, 5, 6)]))
    for a in sorted(dep):
        exiger(proche(dep[a] - res[a], -sol[a], 0.00015), f"solde = ressources − dépenses ({a})", f"{dep[a]} {res[a]} {sol[a]}")
    exiger(round(dep[2025] * 100, 1) == pct_pib, "dépenses 2025 en % du PIB : XLSX = texte", f"{dep[2025]} vs {pct_pib}")
    f21 = lignes("cor/RA2026_P2.xlsx", "Fig 2.1")
    part_dep_pub = serie_ligne(f21, 4)
    exiger(proche(part_dep_pub[2025] * 100, pct_dep_pub, 0.1), "part des dépenses publiques 2025 : XLSX = texte", f"{part_dep_pub[2025]} vs {pct_dep_pub}")

    m = chercher(r"déficitaire en 2025 de (\d+,\d) milliards d.euros, hors charges et produits financiers, soit -\s?(\d+,\d) ?% du PIB", rapport, "solde 2025")
    solde_md, solde_pct_txt = -nombre_fr(m.group(1)), -nombre_fr(m.group(2))
    exiger(round(sol[2025] * 100, 1) == solde_pct_txt, "solde 2025 en % du PIB : XLSX = texte", f"{sol[2025]} vs {solde_pct_txt}")
    pib_implicite_md = solde_md / sol[2025]
    exiger(2800 < pib_implicite_md < 3200, "PIB 2025 implicite crédible (Md€)", str(pib_implicite_md))
    exiger(proche(depenses_md / pib_implicite_md * 100, pct_pib, 0.15), "422,2 Md€ / PIB implicite ≈ 14,1 %", str(depenses_md / pib_implicite_md))

    m = chercher(r"s.établirait à -\s?(\d+,\d) point du PIB en 2070 dans le scénario de référence", rapport, "solde 2070 législation")
    legis_2070 = -nombre_fr(m.group(1))
    m = chercher(r"s.établirait à -\s?(\d+,\d) point de PIB en 2070", rapport, "solde 2070 EEC")
    eec_2070 = -nombre_fr(m.group(1))
    exiger(proche(sol[2070] * 100, legis_2070, 0.06), "solde 2070 (convention conforme à la législation) : XLSX = texte", f"{sol[2070]} vs {legis_2070}")
    exiger(eec_2070 > legis_2070, "la convention EEC dégrade moins le solde que la convention conforme à la législation", f"{eec_2070} vs {legis_2070}")
    chercher(r"convention EEC, pour effort de l.État constant", rapport, "définition EEC")

    note = next(c for r in syn for c in r if isinstance(c, str) and c.startswith("Scénario de référence") and len(c) > 80)
    prod = nombre_fr(chercher(r"productivité horaire du travail de (\d+,\d)\s?%", note, "productivité").group(1))
    chom = nombre_fr(chercher(r"taux de chômage de (\d+,\d)\s?%", note, "chômage").group(1))
    fec = nombre_fr(chercher(r"fécondité de (\d+,\d+) enfant", note, "fécondité").group(1))
    mig = int(chercher(r"solde migratoire net de ([\d\u00a0\u202f ]+) personnes", note, "migration").group(1).replace("\u00a0", "").replace("\u202f", "").replace(" ", ""))

    # effectifs
    cr = "cor/RA2026_donnees_complementaires.xlsx"
    rows = lignes(cr, "Cotisants_Retraités")
    co, co_ref = serie_bloc(rows, "Nombre de cotisants")
    re_, re_ref = serie_bloc(rows, "Nombre de retraités (tous retraités)")
    a_co, s_co, der_obs_co = fusion_obs_ref(co, co_ref)
    a_re, s_re, der_obs_re = fusion_obs_ref(re_, re_ref)
    annees = [a for a in a_co if a in s_re and a >= 2002]
    exiger(annees[0] == 2002 and annees[-1] == 2070 and annees == sorted(set(annees)), "ratio : années 2002 à 2070 strictement croissantes", f"{annees[0]}-{annees[-1]}")
    ratio_serie = []
    for a in annees:
        c, r = s_co[a], s_re[a]
        exiger(20 < c < 40 and 10 < r < 30, f"effectifs en millions crédibles ({a})", f"{c} {r}")
        ratio_serie.append({"annee": a, "cotisants_millions": round(c, 4), "retraites_millions": round(r, 4),
                            "ratio": round(c / r, 4), "observe": a <= min(der_obs_co, der_obs_re)})
    jalons = {a: round(s_co[a] / s_re[a], 2) for a in (2002, 2025, 2040, 2050, 2070)}
    attendu = {2002: 2.14, 2025: 1.77, 2040: 1.64, 2050: 1.54, 2070: 1.30}
    exiger(jalons == attendu, "ratios cotisants/retraités du cahier des charges (2,14 ; 1,77 ; 1,64 ; 1,54 ; 1,30)", f"calculé {jalons}")

    # Figure 2.3 du COR : pension relative (pension moyenne de l'ensemble des retraités / revenu d'activité brut moyen)
    # et rapport cotisants/retraités publiés par le COR : sert aussi à recouper nos ratios calculés depuis les effectifs
    f23 = lignes("cor/RA2026_P2.xlsx", "Fig 2.3")
    pen_obs, pen_ref = serie_bloc(f23, "2.2a Pension moyenne de l")
    rat_obs, rat_ref = serie_bloc(f23, "2.2b Rapport entre le nombre de cotisants")
    _, s_pen, dobs_p = fusion_obs_ref(pen_obs, pen_ref)
    _, s_rat, _ = fusion_obs_ref(rat_obs, rat_ref)
    for ligne in ratio_serie:
        a = ligne["annee"]
        exiger(proche(ligne["ratio"], s_rat[a], 0.0006), f"ratio calculé = ratio publié par le COR (Fig 2.3), {a}", f"{ligne['ratio']} vs {s_rat[a]}")
    pr = {a: round(v * 100, 1) for a, v in s_pen.items() if a >= 2002}
    txt_pr = chercher(r"au revenu d.activité moyen qui passerait de (\d+,\d) % en 2025 à (\d+,\d) % en 2070", rapport, "pension relative")
    exiger((pr[2025], pr[2070]) == (nombre_fr(txt_pr.group(1)), nombre_fr(txt_pr.group(2))), "pension relative 2025 et 2070 : XLSX = texte (54,6 % et 45,3 %)", f"{pr[2025]} {pr[2070]} vs {txt_pr.group(0)}")
    pension_relative = [{"annee": a, "pct": pr[a], "observe": a <= dobs_p} for a in sorted(pr)]

    traj = [{"annee": a, "depenses_pct_pib": round(dep[a] * 100, 2), "ressources_pct_pib": round(res[a] * 100, 2),
             "solde_pct_pib": round(sol[a] * 100, 2)} for a in sorted(dep) if a >= 2002 and a <= 2070 and a in res and a in sol]
    exiger([t["annee"] for t in traj] == list(range(2002, 2071)), "trajectoire solde : 2002 à 2070 sans trou", str(len(traj)))

    base = {"annee": 2025, "source": "COR, rapport annuel de juin 2026 : fichiers XLSX officiels et rapport complet", "source_url": COR_URL}
    return {
        "poids": {**base, "perimetre": "Ensemble des régimes de retraite français légalement obligatoires, y compris FSV, hors RAFP ; dépenses brutes, y compris produits financiers.",
                  "depenses_md": depenses_md, "pct_pib": pct_pib, "pct_depenses_publiques": pct_dep_pub,
                  "pib_implicite_md": round(pib_implicite_md, 0)},
        "solde": {**base, "perimetre": "Même périmètre ; solde hors charges et produits financiers, scénario de référence du COR, convention conforme à la législation.",
                  "solde_2025_md": solde_md, "solde_2025_pct_pib": solde_pct_txt,
                  "solde_2030_pct_pib": round(sol[2030] * 100, 1), "solde_2045_pct_pib": round(sol[2045] * 100, 1), "solde_2070_pct_pib": legis_2070,
                  "hypotheses_reference": {"productivite_horaire_pct": prod, "chomage_pct": chom, "fecondite": fec, "solde_migratoire_par_an": mig},
                  "conventions_2070": [
                      {"nom": "Convention conforme à la législation (convention du scénario de référence)", "solde_pct_pib": legis_2070,
                       "lecture": "L'État équilibre les régimes de ses fonctionnaires et les régimes spéciaux ; le solde ne montre donc pas leur déficit propre."},
                      {"nom": "Convention EEC (effort de l'État constant)", "solde_pct_pib": eec_2070,
                       "lecture": "La contribution de l'État reste constante en part de PIB (moyenne 2021-2025) ; le solde retraite est moins dégradé, celui du budget de l'État l'est d'autant plus."},
                  ],
                  "source_conventions": "COR, rapport de juin 2026, partie 2 chapitre 2 et annexe 2 (« Quelle que soit la convention adoptée, le solde global des finances publiques n'en est pas affecté »)",
                  "trajectoire": traj},
        "ratio_cotisants_retraites": {**base, "annee": 2025, "perimetre": "Cotisants et retraités (tous retraités), tous régimes ; observé jusqu'en 2024, projeté ensuite (scénario de référence).",
                                      "dernier_observe": min(der_obs_co, der_obs_re), "jalons": {str(a): v for a, v in jalons.items()}, "serie": ratio_serie},
        "pension_relative": {**base, "perimetre": "Pension brute moyenne de l'ensemble des retraités rapportée à la rémunération brute moyenne des cotisants (euros 2023) ; observée jusqu'en 2025.",
                             "pct_2025": pr[2025], "pct_2070": pr[2070], "dernier_observe": dobs_p, "serie": pension_relative},
    }


# ---------------------------------------------------------------- Cour des comptes
def construire_cour_des_comptes() -> dict:
    t = texte_pdf("cdc-2025-02-retraites.pdf")
    m = chercher(r"Dès 2025, le déficit tous régimes, tel que calculé par la Cour, devrait atteindre (\d+,\d) Md€", t, "déficit 2025")
    d25 = nombre_fr(m.group(1))
    m = chercher(r"atteindre près de (\d+) Md€ hors inflation en 2035, puis autour de (\d+) Md€ en 2045", t, "déficits 2035 et 2045")
    d35, d45 = float(m.group(1)), float(m.group(2))
    exiger(d25 < d35 < d45, "déficits de la Cour strictement croissants", f"{d25} {d35} {d45}")
    exiger((d35, d45) == (15.0, 30.0), "cahier des charges : ~15 Md€ en 2035, ~30 Md€ en 2045", f"{d35} {d45}")
    m = chercher(r"fonctionnaires territoriaux et hospitaliers resterait dans une situation défavorable \(- ?(\d+) Md€ en 2045\)", t, "CNRACL 2045")
    cnracl45 = -float(m.group(1))
    m = chercher(r"déficit de la CNRACL à (\d+) Md€ en 2030", t, "CNRACL 2030")
    cnracl30 = -float(m.group(1))
    citation = (
        "Au demeurant, ces différents modes de présentation des soldes sont sans incidence "
        "sur la charge qui, au final, pèse sur les finances publiques prises dans leur ensemble "
        "(État, collectivités territoriales et sécurité sociale)."
    )
    norm = lambda s: re.sub(r"\s+", " ", s.replace("’", "'")).strip()
    assert norm(citation) in norm(t), "Citation Cour des comptes absente mot pour mot du PDF source" 
    return {
        "annee": 2025, "source": "Cour des comptes, « Situation financière et perspectives du système de retraites », communication au Premier ministre, février 2025",
        "source_url": "https://www.ccomptes.fr/fr/publications/situation-financiere-et-perspectives-du-systeme-de-retraites",
        "perimetre": "Déficit tous régimes tel que calculé par la Cour, hors produits et charges financières, en euros constants 2024 (hors inflation), horizon 2045.",
        "deficit_2025_md": -d25, "deficit_2035_md": -d35, "deficit_2045_md": -d45,
        "cnracl_2030_md_estimation_rapport_cite": cnracl30, "cnracl_2045_md": cnracl45,
        "cnracl_note": "La Cour cite un rapport qui estime le déficit de la CNRACL (fonctionnaires territoriaux et hospitaliers) à 10 Md€ en 2030 ; elle projette -7 Md€ en 2045.",
        "conventions_citation": "Au demeurant, ces différents modes de présentation des soldes sont sans incidence sur la charge qui, au final, pèse sur les finances publiques prises dans leur ensemble (État, collectivités territoriales et sécurité sociale).",
        "note_cahier_des_charges": "La formule « aucun déficit caché » n'apparaît pas dans le rapport ; on cite la phrase exacte ci-dessus.",
    }


# ---------------------------------------------------------------- engagements de l'État
def construire_engagements() -> dict:
    t = texte_pdf("etat/compte-general-etat-2025.pdf", layout=True)
    m = chercher(r"Fonctionnaires civils de l'État et militaires y compris La Poste\s+([\d ]+?)\s{2,}([\d ]+?)\s{2,}(-?[\d ]+)\n", t, "engagements")
    e25, e24, var = (int(x.replace(" ", "")) for x in m.groups())
    exiger(e25 - e24 == var, "variation = 2025 − 2024", f"{e25} {e24} {var}")
    exiger("2,21%" in t and "1,38%" in t, "taux d'actualisation 2,21 % (2025) et 1,38 % (2024) présents dans le compte général", "")
    recap = json.loads((ROOT / "app/src/data/recap.json").read_text())["dette"]
    exiger(recap["periode_avant"] == "2025-Q4", "dette recap.json : période 2025-Q4 attendue", recap["periode_avant"])
    return {
        "annee": 2025, "source": "Compte général de l'État 2025, note 25 « Engagements de retraite de l'État » (hors bilan, comptabilité d'exercice)",
        "source_url": "https://www.assemblee-nationale.fr/dyn/contenu/visualisation/1109786/file/Compte%20g%C3%A9n%C3%A9ral%20de%20l%27Etat%202025.pdf",
        "perimetre": "Valeur actuelle probable des pensions futures correspondant aux droits déjà acquis par les fonctionnaires civils de l'État et les militaires, La Poste incluse, au 31 décembre 2025. Ce n'est pas de la dette au sens de Maastricht.",
        "engagements_md": round(e25 / 1000, 1), "engagements_md_2024": round(e24 / 1000, 1),
        "taux_actualisation_pct_2025": 2.21, "taux_actualisation_pct_2024": 1.38,
        "explication_variation": "La baisse entre 2024 et 2025 vient surtout de la hausse du taux d'actualisation (2,21 % contre 1,38 %), pas d'un remboursement.",
        "dette_maastricht_distincte": {"periode": recap["periode_avant"], "pct_pib": recap["pct_pib_avant"], "md": recap["md_avant"],
                                       "source": recap["source"], "source_url": recap["source_url"]},
    }


# ---------------------------------------------------------------- OCDE
PAYS_OCDE = [("France", "FR"), ("Netherlands", "NL"), ("Sweden", "SE"), ("Switzerland", "CH")]


def bloc_tableau(texte: str, titre: str, n: int = 140) -> list[str]:
    idx = [i for i, l in enumerate(texte.splitlines()) if l.startswith(titre)]
    L = texte.splitlines()
    return L[idx[-1]: idx[-1] + n]


def nombres(s: str) -> list[float]:
    return [float(x) for x in re.findall(r"-?\d+\.\d+", s)]


def ligne_pays(bloc: list[str], nom: str) -> str:
    for l in bloc:
        if re.match(rf"\s*{nom}\*?\s", l):
            return l
    echouer("ligne pays introuvable", nom)
    return ""


def construire_ocde() -> dict:
    plein = texte_pdf("oecd/pensions-at-a-glance-2025.pdf", layout=True)
    t42 = bloc_tableau(plein, "Table 4.2.")
    t45 = bloc_tableau(plein, "Table 4.5.")
    t92 = bloc_tableau(plein, "Table 9.2.", 120)
    t83 = bloc_tableau(plein, "Table 8.3.", 70)
    t35 = "\n".join(bloc_tableau(plein, "Table 3.5.", 60))
    pays = []
    for nom, code in PAYS_OCDE:
        prof = texte_pdf(f"oecd/PAG2025-country-profile-{nom}.pdf", layout=True)
        depense_pub = float(chercher(r"Public pension spending\s+% of GDP\s+(\d+\.\d)", prof, f"dépense publique {nom}").group(1))
        ligne42 = nombres(ligne_pays(t42, nom))
        pub, priv, tot = (ligne42[1], 0.0, ligne42[4]) if len(ligne42) == 6 else (ligne42[1], ligne42[4], ligne42[7])
        net = nombres(ligne_pays(t45, nom))[4]
        net_prof = nombres(chercher(r"Net replacement rate\s+([\d. ]+)", prof, f"taux de remplacement net {nom}").group(1))[2]
        exiger(net == net_prof, f"taux de remplacement net {nom} : tableau 4.5 = fiche pays", f"{net} {net_prof}")
        exiger(proche(pub + priv, tot, 0.2), f"répartition publique + privée = total ({nom})", f"{pub} {priv} {tot}")
        l92 = re.sub(r"\s+", " ", ligne_pays(t92, nom)).strip().split(" ")
        actifs = float(l92[1])
        n83 = nombres(ligne_pays(t83, nom))
        prive_dep, total_dep = n83[4], n83[6]
        exiger(proche(depense_pub + prive_dep, total_dep, 0.2), f"dépense publique + privée = total ({nom})", f"{depense_pub} {prive_dep} {total_dep}")
        if nom == "France":
            age = float(chercher(r"France\s+DB, Min\s+(\d+\.\d)\s+(\d+\.\d)", t35, "âge France").group(2))
        elif nom == "Netherlands":
            age = float(chercher(r"Netherlands\s+Basic\s+n\.a\.\s+(\d+\.\d)", t35, "âge Pays-Bas").group(1))
        elif nom == "Sweden":
            age = float(chercher(r"Sweden\s+Basic, T\s+n\.a\.\s+(\d+\.\d)", t35, "âge Suède").group(1))
        else:
            age = float(chercher(r"Switzerland\s+M\s+DB, Min\s+(\d+\.\d)\s+(\d+\.\d)", t35, "âge Suisse").group(2))
        exiger(0 <= actifs < 250 and 55 <= age <= 70 and 30 <= net <= 110, f"fourchettes crédibles ({nom})", f"{actifs} {age} {net}")
        pays.append({"pays": nom, "code": code, "taux_remplacement_net_salaire_moyen_pct": net,
                     "taux_remplacement_brut_public_pct": pub, "taux_remplacement_brut_prive_obligatoire_pct": priv, "taux_remplacement_brut_total_pct": tot,
                     "depense_publique_pct_pib": depense_pub, "depense_privee_pct_pib": prive_dep, "depense_totale_pct_pib": total_dep,
                     "actifs_fonds_de_pension_pct_pib": actifs, "age_normal_2024": age})
    france = pays[0]
    exiger(france["taux_remplacement_brut_prive_obligatoire_pct"] == 0.0 and france["actifs_fonds_de_pension_pct_pib"] < 20, "France : essentiellement répartition", str(france))
    return {
        "annee": 2024, "source": "OCDE, Pensions at a Glance 2025 : tableaux 3.5, 4.2, 4.5, 8.3, 9.2 et fiches pays",
        "source_url": OECD_PAG,
        "perimetre": "Salarié du secteur privé au salaire moyen, personne entrant sur le marché du travail en 2024 à 22 ans (règles actuelles), carrière complète, régimes obligatoires publics et privés ; actifs des fonds de pension et prestataires de retraite fin 2024 en % du PIB ; âge normal d'un homme en 2024 (Suède : âge de la pension de garantie, la pension liée aux revenus est liquidable dès 63 ans).",
        "pays": pays,
    }


# ---------------------------------------------------------------- bourse
def percentile(valeurs: list[float], p: float) -> float:
    v = sorted(valeurs)
    k = (len(v) - 1) * p / 100
    f = int(k)
    c = min(f + 1, len(v) - 1)
    return v[f] + (v[c] - v[f]) * (k - f)


FENETRES_KRACH = [("Éclatement de la bulle internet", "2000-01", "2003-12"), ("Crise financière de 2008", "2007-01", "2009-12"),
                  ("Covid-19", "2020-01", "2020-12"), ("Hausse des taux et de l'inflation", "2021-06", "2023-06")]


def construire_bourse() -> dict:
    df = pd.read_excel(RAW / "bourse/shiller_ie_data.xls", sheet_name="Data", header=None, engine="xlrd")
    d = df.iloc[8:, [0, 5, 9]].copy()
    d.columns = ["date", "frac", "rtp"]
    d = d[pd.to_numeric(d["rtp"], errors="coerce").notna() & pd.to_numeric(d["frac"], errors="coerce").notna()]
    pts = []
    for frac, rtp in zip(d["frac"].astype(float), d["rtp"].astype(float)):
        an = int(frac + 1e-6)
        mois = int(round((frac - an) * 12 + 0.5))
        pts.append((f"{an}-{mois:02d}", an, mois, rtp))
    cles = [p[0] for p in pts]
    exiger(cles == sorted(set(cles)), "mois strictement croissants, sans doublon", "")
    exiger(cles[0] == "1871-01" and cles[-1] >= "2026-11", "série de 1871 à fin 2026", f"{cles[0]} {cles[-1]}")
    for (a, b) in zip(pts, pts[1:]):
        exiger((b[1] * 12 + b[2]) - (a[1] * 12 + a[2]) == 1, "aucun mois manquant", f"{a[0]} {b[0]}")
    exiger(all(p[3] > 0 for p in pts), "indice strictement positif", "")
    idx = {p[0]: p[3] for p in pts}
    n = len(pts)
    vals = [p[3] for p in pts]

    scen = {}
    for duree in (20, 30, 40):
        rend = [(vals[i + 12 * duree] / vals[i]) ** (1 / duree) - 1 for i in range(n - 12 * duree)]
        p10, p50, p90 = (percentile(rend, p) * 100 for p in (10, 50, 90))
        exiger(p10 < p50 < p90, f"prudent < médian < optimiste ({duree} ans)", f"{p10} {p50} {p90}")
        exiger(-2 < p10 and p90 < 12, f"rendements réels crédibles ({duree} ans)", f"{p10} {p50} {p90}")
        scen[str(duree)] = {"fenetres": len(rend), "premiere_fenetre": f"{cles[0]} → {cles[12 * duree]}", "derniere_fenetre": f"{cles[n - 1 - 12 * duree]} → {cles[-1]}",
                            "minimum_pct": round(min(rend) * 100, 2), "prudent_pct": round(p10, 2), "median_pct": round(p50, 2), "optimiste_pct": round(p90, 2), "maximum_pct": round(max(rend) * 100, 2)}

    debut, fin = "1986-01", cles[-1]
    base = idx[debut]
    courbe = [(c, round(idx[c] / base * 100, 1)) for c in cles if debut <= c <= fin]
    exiger(len(courbe) == (int(fin[:4]) - 1986) * 12 + int(fin[5:]), "courbe 1986 à aujourd'hui sans trou", str(len(courbe)))
    annees_courbe = (len(courbe) - 1) / 12
    realise = ((idx[fin] / base) ** (1 / annees_courbe) - 1) * 100

    krachs = []
    for nom, a, b in FENETRES_KRACH:
        fen = [(c, idx[c]) for c in cles if a <= c <= b]
        pic, creux, pire = None, None, 0.0
        sommet = fen[0]
        for c, v in fen:
            if v > sommet[1]:
                sommet = (c, v)
            dd = v / sommet[1] - 1
            if dd < pire:
                pire, pic, creux = dd, sommet, (c, v)
        exiger(-0.80 < pire < -0.10, f"baisse crédible ({nom})", str(pire))
        reprise = next((c for c in cles if c > creux[0] and idx[c] >= pic[1]), None)
        krachs.append({"nom": nom, "pic": pic[0], "creux": creux[0], "baisse_pct": round(pire * 100, 1), "retour_au_pic": reprise})
    return {
        "annee": int(fin[:4]), "source": "Robert J. Shiller (Yale), « Stock Market Data Used in Irrational Exuberance » (ie_data.xls) : indice S&P 500 composite, dividendes réinvestis, déflaté par l'indice des prix à la consommation américain",
        "source_url": "https://shillerdata.com/",
        "perimetre": "Actions américaines (S&P 500), en dollars, rendement réel (net d'inflation américaine), dividendes réinvestis, avant frais de gestion, impôts et effet de change. Le dernier point (" + fin + ") est le cours de clôture du 3 décembre 2026 d'après la note du fichier.",
        "methode_scenarios": "Rendement réel annualisé = (indice réel fin / indice réel début)^(1/durée) − 1, sur toutes les fenêtres glissantes mensuelles de la durée voulue depuis janvier 1871. Prudent = 10e percentile, médian = 50e, optimiste = 90e (interpolation linéaire). Les fenêtres se chevauchent : elles ne sont pas indépendantes.",
        "scenarios_par_duree_ans": scen, "scenario_par_defaut_duree_ans": 30,
        "debut_serie": cles[0], "fin_serie": fin, "nb_mois": n,
        "courbe_base_100": {"debut": debut, "fin": fin, "indice_reel_base_100": [v for _, v in courbe], "rendement_reel_annualise_pct": round(realise, 2)},
        "krachs": krachs,
    }


# ---------------------------------------------------------------- simulateur
def construire_cotisations() -> dict:
    b = json.loads((ROOT / "data/fiscalite/baremes-2026.json").read_text())
    s, p = b["salarie_prive_cotisations_salariales"], b["salarie_prive_cotisations_patronales"]
    t1_sal = s["vieillesse_deplafonnee"] + s["vieillesse_plafonnee"] + s["agirc_arrco_t1_salarie"] + s["ceg_t1_salarie"]
    t2_sal = s["vieillesse_deplafonnee"] + s["agirc_arrco_t2_salarie"] + s["ceg_t2_salarie"]
    t1_emp = p["vieillesse_deplafonnee"] + p["vieillesse_plafonnee"] + p["agirc_arrco_t1_employeur"] + p["ceg_employeur"]["t1"]
    t2_emp = p["vieillesse_deplafonnee"] + p["agirc_arrco_t2_employeur"] + p["ceg_employeur"]["t2"]
    exiger(proche(t1_sal * 100, 11.3, 0.1), "cotisation retraite salariale sous le plafond ≈ 11,3 % (OCDE Table 8.1)", str(t1_sal))
    exiger(proche(t1_emp * 100, 16.5, 0.4), "cotisation retraite patronale sous le plafond ≈ 16,5 % (OCDE Table 8.1)", str(t1_emp))
    exiger(all(0 < x < 0.3 for x in (t1_sal, t2_sal, t1_emp, t2_emp)), "taux de cotisation retraite entre 0 et 30 %", str((t1_sal, t2_sal, t1_emp, t2_emp)))
    return {"annee": b["meta"].get("annee", 2026) if isinstance(b.get("meta"), dict) else 2026,
            "source": "Taux Urssaf 2026 déjà utilisés par le simulateur (data/fiscalite/baremes-2026.json)", "source_url": b["salarie_prive_cotisations_salariales"].get("source_url", "https://www.urssaf.fr/accueil/outils-documentation/taux-baremes/taux-cotisations-secteur-prive.html"),
            "perimetre": "Salarié du secteur privé non cadre ou cadre : vieillesse de base, Agirc-Arrco, contribution d'équilibre général (CEG) ; hors CET, hors fonction publique.",
            "pass_annuel_euros": b["pass"]["annuel"],
            "salarie": {"tranche_1_pct": round(t1_sal * 100, 2), "tranche_2_pct": round(t2_sal * 100, 2)},
            "employeur": {"tranche_1_pct": round(t1_emp * 100, 2), "tranche_2_pct": round(t2_emp * 100, 2)},
            "tranche_1": "jusqu'à 1 plafond annuel de la Sécurité sociale", "tranche_2": "entre 1 et 8 plafonds",
            "recoupement_ocde": "OCDE Table 8.1 (2024) : salarié 11,3 %, employeur 16,5 % sous le plafond."}


def main() -> None:
    fichiers = []
    for rel, url in FICHIERS.items():
        exiger((RAW / rel).exists(), "fichier brut présent", rel)
        fichiers.append({"fichier": f"data/retraites/raw/{rel}", "url": url, "sha256": sha256(RAW / rel)})
    cor = construire_cor()
    data = {
        "meta": {"genere": dt.date.today().isoformat(), "script": "data/retraites/build_retraites.py", "unites": "Md€ = milliards d'euros ; % PIB = point de pourcentage du produit intérieur brut ; millions de personnes"},
        **cor,
        "cour_des_comptes": construire_cour_des_comptes(),
        "engagements_fonctionnaires_etat": construire_engagements(),
        "systemes_mixtes": construire_ocde(),
        "bourse": construire_bourse(),
        "cotisations_simulateur": construire_cotisations(),
        "fichiers_bruts": fichiers,
    }
    texte = json.dumps(data, ensure_ascii=False, indent=1)
    exiger("NaN" not in texte and "Infinity" not in texte and "null" not in texte.replace('"retour_au_pic": null', ""), "aucun NaN ni null non documenté", "")
    OUT.write_text(texte + "\n")
    print(f"OK : {OUT.relative_to(ROOT)} ({len(texte) // 1024} Ko)")


if __name__ == "__main__":
    main()
