#!/usr/bin/env python3
"""Construit data/vue-ensemble.json : les chiffres affichés par index.html.

Premiers chiffres trouvés, à affiner. Chaque bloc porte son année, sa source et sa fiabilité.
"""
from __future__ import annotations
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"

MISSION_TIPS = {
    "Remboursements et dégrèvements": "Impôts rendus ou annulés (crédits d'impôt, trop-perçus). C'est de l'argent qui n'est pas dépensé au sens habituel : il revient aux contribuables.",
    "Enseignement scolaire": "Surtout les salaires des enseignants du primaire et du secondaire.",
    "Défense": "Armées : personnel, équipements, opérations. Hors pensions.",
    "Engagements financiers de l'Etat": "Surtout les intérêts de la dette de l'État (programme 117).",
    "Recherche et enseignement supérieur": "Universités, organismes de recherche (CNRS, CEA), spatial (CNES).",
    "Solidarité, insertion et égalité des chances": "Prime d'activité, allocation aux adultes handicapés.",
    "Sécurités": "Police, gendarmerie, sécurité civile.",
    "Écologie, développement et mobilité durables": "Transports, énergie, environnement.",
    "Cohésion des territoires": "Aides au logement (APL), hébergement d'urgence, politique de la ville.",
    "Travail, emploi et administration des ministères sociaux": "Apprentissage, politiques de l'emploi.",
    "Aide publique au développement": "Programmes 110 (Trésor), 209 (Affaires étrangères), 365 (AFD). Ce n'est qu'une partie de l'aide comptée par l'OCDE.",
    "Action extérieure de l'Etat": "Diplomatie, contributions à l'ONU et aux opérations de maintien de la paix, OTAN civil.",
    "Immigration, asile et intégration": "Accueil des demandeurs d'asile, intégration.",
    "Investir pour la France de 2030": "Plan d'investissement France 2030.",
}

COFOG_TIPS = {
    "GF10": "Retraites, famille, chômage, handicap, logement social, minima sociaux. La vieillesse pèse à elle seule 392 Md€.",
    "GF07": "Hôpitaux, soins de ville, médicaments, remboursés surtout par l'Assurance maladie.",
    "GF01": "Fonctionnement des administrations, intérêts de la dette (58,9 Md€), aide économique à l'étranger (4,9 Md€), recherche fondamentale.",
    "GF04": "Transports, énergie, aides aux entreprises, emploi.",
    "GF09": "Écoles, collèges, lycées, universités.",
    "GF02": "Armées, dont 2,0 Md€ d'aide militaire à des pays étrangers en 2024.",
    "GF03": "Police, justice, prisons, pompiers.",
    "GF08": "Sport, culture, audiovisuel public.",
    "GF06": "Logement, eau, aménagement.",
    "GF05": "Déchets, eaux usées, pollution, biodiversité.",
}


def budget():
    rows = [r for r in csv.DictReader((RAW / "lfi-2026.csv").open(encoding="utf-8")) if r["niveau"] == "mission"]
    missions = [{"nom": r["mission"], "cp": round(int(r["cp"]) / 1e9, 2), "ae": round(int(r["ae"]) / 1e9, 2),
                 "info": MISSION_TIPS.get(r["mission"], "")} for r in rows]
    missions.sort(key=lambda m: -m["cp"])
    return {
        "titre": "Budget général de l'État par mission",
        "annee": "2026 (loi de finances initiale)",
        "unite": "Md€, crédits de paiement",
        "source": "Chiffres publics, fichier lfi-2026.csv (repris des documents budgétaires)",
        "url": "https://comptespublics.fr/donnees/budget/lfi-2026.csv",
        "fiabilite": "vérifié",
        "total": round(sum(m["cp"] for m in missions), 2),
        "missions": missions,
        "hors_budget": [
            {"nom": "Prélèvement sur recettes au profit de l'UE", "montant": 28.44, "annee": "2026",
             "info": "Contribution de la France au budget de l'Union européenne, déduite des recettes avant le budget général : elle n'apparaît dans aucune mission.",
             "source": "Loi de finances 2026, article d'évaluation du prélèvement (montant repris de la recherche web)", "fiabilite": "non vérifié"},
            {"nom": "Prêts du Trésor à des États étrangers (P851)", "montant": 0.83, "annee": "2026",
             "info": "Prêts remboursables, liés à des achats de biens français. Compte spécial, hors budget général.",
             "source": "PAP 2026, compte « Prêts à des États étrangers »", "fiabilite": "vérifié"},
        ],
        "note": "Le total brut compte les remboursements et dégrèvements d'impôts (145,6 Md€), qui ne sont pas des dépenses au sens courant.",
    }


def apu():
    d = json.load((RAW / "eurostat-cofog-fr-2024.json").open(encoding="utf-8"))
    cat = d["dimension"]["cofog99"]["category"]
    inv = {v: k for k, v in cat["index"].items()}
    vals = {inv[int(k)]: v for k, v in d["value"].items()}
    funcs = []
    for code in sorted(c for c in vals if len(c) == 4 and c.startswith("GF")):
        subs = sorted(((c, vals[c]) for c in vals if len(c) == 6 and c.startswith(code)), key=lambda x: -x[1])[:4]
        funcs.append({"code": code, "nom": cat["label"][code], "md": round(vals[code] / 1000, 1),
                      "info": COFOG_TIPS.get(code, ""),
                      "detail": [{"nom": cat["label"][c], "md": round(v / 1000, 1)} for c, v in subs]})
    funcs.sort(key=lambda f: -f["md"])
    return {
        "titre": "Toutes les administrations publiques par fonction",
        "annee": "2024",
        "unite": "Md€",
        "source": "Eurostat, dépenses des administrations publiques par fonction (gov_10a_exp, COFOG)",
        "url": "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_exp?geo=FR&time=2024&sector=S13&na_item=TE&unit=MIO_EUR&lang=fr",
        "fiabilite": "vérifié",
        "total": round(vals["TOTAL"] / 1000, 1),
        "fonctions": funcs,
        "note": "État, Sécurité sociale et collectivités ensemble, transferts entre eux neutralisés. Total 2024 : 1 671,8 Md€.",
        "repere_international": {"aide_eco_exterieure": round(vals["GF0102"] / 1000, 2), "aide_militaire": round(vals["GF0203"] / 1000, 2)},
    }


def international():
    a = json.load((ROOT / "data" / "aide-par-pays.json").open(encoding="utf-8"))
    c = {x["code"]: x for x in a["canaux"]}
    e = lambda k: c[k]["eur"]["2024"]
    canaux = [
        {"nom": "Aide bilatérale (de la France vers un pays)", "md": e("1015"), "info": "Projets, prêts et dons de l'AFD, experts, mais aussi des coûts dépensés en France : réfugiés et étudiants étrangers."},
        {"nom": "Institutions de l'UE", "md": e("2102"), "info": "Part de la contribution française au budget de l'UE et au Fonds européen de développement comptée comme aide."},
        {"nom": "Agences de l'ONU", "md": e("2101"), "info": "HCR, PAM, UNICEF, OMS, UNRWA et autres."},
        {"nom": "Banque mondiale, IDA", "md": e("2103"), "info": "Guichet de dons et prêts très bon marché aux pays les plus pauvres."},
        {"nom": "Banques régionales de développement", "md": e("2105"), "info": "Banque africaine de développement et son fonds, banques asiatique et interaméricaine."},
        {"nom": "Fonds pour l'environnement mondial", "md": e("2106"), "info": "Fonds multilatéral pour l'environnement."},
        {"nom": "Autres Banque mondiale", "md": e("2104"), "info": "BIRD, SFI, MIGA."},
        {"nom": "Autres organisations", "md": e("2108"), "info": "Fonds mondial, Gavi, Fonds vert pour le climat, etc."},
    ]
    for x in canaux:
        x["md"] = round(x["md"], 1)
    composantes = [
        ("Projets", "1300", "Projets financés par prêt ou don."),
        ("Réfugiés en France", "1820", "Coût d'accueil des demandeurs d'asile la première année, compté comme aide. L'argent est dépensé en France."),
        ("Étudiants étrangers en France", "1500", "Bourses et coût de leur scolarité dans les universités françaises (écolage). Dépensé en France."),
        ("Instruments du secteur privé", "3400", "Prêts et prises de participation à des entreprises, surtout via Proparco."),
        ("Frais administratifs", "1700", "Fonctionnement des administrations qui gèrent l'aide."),
        ("Experts et assistance technique", "1400", "Experts envoyés, formations."),
        ("ONG et fonds dédiés", "1200", "Contributions aux ONG et fonds gérés par d'autres."),
        ("Annulations de dette", "1610", "Dettes que la France renonce à se faire rembourser."),
        ("Aide budgétaire", "1100", "Argent versé au budget d'un État. Négatif en 2024 : les remboursements dépassent les versements."),
    ]
    comp = [{"nom": n, "md": round(e(k), 1), "info": i} for n, k, i in composantes]
    pays = []
    for p in a["pays"]:
        if p.get("absent_ocde") or not (p.get("top30") or p.get("suivi")):
            continue
        g = lambda m: p[m]["2024"]
        pays.append({"code": p["code"], "nom": p["nom"], "rang": p.get("rang_2024_net"),
                     "top30": p["top30"], "suivi": p["suivi"], "region": p.get("region", ""),
                     "net": g("net"), "brut": g("brut"), "dons": g("dons"), "prets": g("prets_bruts"),
                     "multi": g("multilateral_impute"), "engag": g("engagements"),
                     "net2023": p["net"]["2023"], "net2022": p["net"]["2022"]})
    pays.sort(key=lambda x: (x["rang"] or 999))
    agg = {x["code"]: {"nom": x["nom"], "net": x["net"]["2024"], "brut": x["brut"]["2024"],
                       "dons": x["dons"]["2024"], "prets": x["prets_bruts"]["2024"],
                       "multi": x["multilateral_impute"]["2024"]} for x in a["agregats"]}
    return {
        "titre": "Aides et transferts vers l'étranger",
        "canaux": {"annee": "2024", "unite": "M€, versements nets", "source": "OCDE, DAC1 (API, en euros)", "fiabilite": "vérifié",
                   "total": round(e("1010"), 1), "lignes": canaux, "composantes": comp},
        "pays": {"annee": "2024", "unite": "M$ courants, versements", "source": "OCDE, DAC2A et DAC3A (API)", "fiabilite": "vérifié",
                 "lignes": pays, "agregats": agg},
        "hors_apd": [
            {"nom": "Ukraine, aide militaire (cumul)", "montant": "6,5 Md€", "annee": "fév. 2022 à fin 2025", "nature": "cessions et achats d'armes, dont jusqu'à 2,1 Md€ via la FEP",
             "source": "Ministère des Armées, rapport au Parlement 2026 (via Chiffres publics)", "fiabilite": "vérifié"},
            {"nom": "Ukraine, aide bilatérale totale selon Kiel", "montant": "7,9 Md€", "annee": "cumul à août 2026", "nature": "militaire 6,2, humanitaire 0,9, financier 0,8",
             "source": "Institut de Kiel, 31e édition", "fiabilite": "vérifié"},
            {"nom": "Ukraine, facilité européenne : part française", "montant": "274 M€", "annee": "2025 (513 M€ prévus en 2026)", "nature": "via le budget de l'UE (16,2 %)",
             "source": "Document budgétaire français (repris de la recherche)", "fiabilite": "non vérifié"},
            {"nom": "Budget de l'UE (prélèvement sur recettes)", "montant": "28,4 Md€", "annee": "2026", "nature": "contribution brute ; une partie revient en France",
             "source": "Loi de finances 2026", "fiabilite": "non vérifié"},
            {"nom": "Facilité européenne pour la paix", "montant": "104 M€", "annee": "2026", "nature": "contribution hors budget de l'UE",
             "source": "AN, avis Action extérieure PLF 2026", "fiabilite": "vérifié"},
            {"nom": "ONU : opérations de maintien de la paix", "montant": "205,4 M€", "annee": "2026", "nature": "contribution obligatoire (4,6 %)",
             "source": "AN, avis Action extérieure PLF 2026", "fiabilite": "vérifié"},
            {"nom": "ONU et agences (contributions)", "montant": "277 M€", "annee": "2026", "nature": "contributions obligatoires et volontaires",
             "source": "AN, avis Action extérieure PLF 2026", "fiabilite": "vérifié"},
            {"nom": "OTAN (budget civil, MEAE)", "montant": "51 M€", "annee": "2026", "nature": "contribution",
             "source": "AN, avis Action extérieure PLF 2026", "fiabilite": "vérifié"},
            {"nom": "Aide militaire à des pays étrangers", "montant": "2,0 Md€", "annee": "2024", "nature": "fonction COFOG 02.3",
             "source": "Eurostat, gov_10a_exp", "fiabilite": "vérifié"},
            {"nom": "Annulations de dette (Club de Paris, PPTE)", "montant": "17,6 Md€", "annee": "cumul 1989-2024", "nature": "annulations, plus 5,7 Md€ de C2D",
             "source": "AN, question écrite 4277", "fiabilite": "vérifié"},
            {"nom": "Prêts du Trésor à des États (P851)", "montant": "828,6 M€", "annee": "2026", "nature": "prêts remboursables",
             "source": "PAP 2026", "fiabilite": "vérifié"},
            {"nom": "AFD, financements signés", "montant": "7,5 Md", "annee": "2024", "nature": "prêts 6,1 et subventions 1,4, y compris hors APD et fonds UE",
             "source": "AFD open data", "fiabilite": "partiel"},
            {"nom": "Finance climat internationale", "montant": "7,2 Md€", "annee": "2024", "nature": "surtout des prêts ; objectif 6 Md€ par an",
             "source": "Ministère de la Transition écologique", "fiabilite": "non vérifié"},
            {"nom": "Fonds de solidarité pour le développement (P384)", "montant": "738 M€", "annee": "2026", "nature": "contributions : Fonds vert, Fonds mondial, Gavi",
             "source": "PAP 2026", "fiabilite": "non vérifié"},
            {"nom": "Humanitaire d'urgence (FUHS)", "montant": "194 M€", "annee": "2026", "nature": "dons",
             "source": "AN, rapport spécial APD PLF 2026", "fiabilite": "vérifié"},
            {"nom": "Francophonie (OIF)", "montant": "15,6 M€", "annee": "2026", "nature": "contribution statutaire",
             "source": "OIF, résolution budgétaire 2026", "fiabilite": "vérifié"},
        ],
    }


def main():
    out = {"genere_le": "2026-12-02", "fuseau": "Europe/Paris",
           "budget": budget(), "apu": apu(), "international": international()}
    p = ROOT / "data" / "vue-ensemble.json"
    p.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(p, out["budget"]["total"], out["apu"]["total"], out["international"]["canaux"]["total"], len(out["international"]["pays"]["lignes"]))


if __name__ == "__main__":
    main()
