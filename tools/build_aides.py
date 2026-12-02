#!/usr/bin/env python3
"""Construit data/aide-par-pays.json et .csv à partir des extractions OCDE de data/raw/.

Extractions faites le 2 décembre 2026 (Europe/Paris), API SDMX de l'OCDE, sans clé :
  DAC2A (versements par pays) : mesures 206 net, 240 brut, 201 dons, 204 prêts bruts,
  205 remboursements, 106 multilatéral imputé, 216 humanitaire.
  DAC3A (engagements) : 305 APD engagée, 304 prêts engagés.
  DAC1 (France, par canal) : versements nets, USD et euros.
Montants en millions de dollars US courants pour les pays (l'OCDE ne publie pas DAC2A en euros).
"""
from __future__ import annotations
import csv
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
YEARS = ["2020", "2021", "2022", "2023", "2024"]

DAC2A = {"206": "net", "240": "brut", "201": "dons", "204": "prets_bruts",
         "205": "remboursements", "106": "multilateral_impute", "216": "humanitaire"}
DAC3A = {"305": "engagements", "304": "engagements_prets"}
GROUP_ISO = {"ACP", "LDC"}

NOTED = {
    "DZA": "Maghreb", "MAR": "Maghreb", "TUN": "Maghreb", "LBY": "Maghreb", "EGY": "Afrique du Nord",
    "MLI": "Sahel", "BFA": "Sahel", "NER": "Sahel", "TCD": "Sahel", "MRT": "Sahel",
    "SEN": "Afrique de l'Ouest", "CIV": "Afrique de l'Ouest", "COM": "Océan Indien",
    "MDG": "Océan Indien", "UKR": "Europe", "TUR": "Europe", "ARM": "Europe",
    "CHN": "Asie", "IND": "Asie", "AFG": "Asie", "PSE": "Moyen-Orient",
    "LBN": "Moyen-Orient", "SYR": "Moyen-Orient", "HTI": "Caraïbes",
}
AGGREGATES = {
    "ALLR": "Tous receveurs (bilatéral + multilatéral)",
    "DPGC": "Pays en développement (bilatéral)",
    "ALLMR": "Organisations multilatérales (contributions)",
    "F": "Afrique",
    "F6": "Afrique subsaharienne",
    "F4": "Afrique du Nord",
    "S": "Asie",
    "E": "Europe",
    "A": "Amérique",
    "O": "Océanie",
}
FR_NAMES = {
    "CIV": "Côte d'Ivoire", "MAR": "Maroc", "BGD": "Bangladesh", "EGY": "Égypte", "BEN": "Bénin",
    "UZB": "Ouzbékistan", "NGA": "Nigeria", "KHM": "Cambodge", "WLF": "Wallis-et-Futuna",
    "LBN": "Liban", "SEN": "Sénégal", "DOM": "République dominicaine", "DZA": "Algérie",
    "GIN": "Guinée", "CMR": "Cameroun", "SOM": "Somalie", "TZA": "Tanzanie", "UKR": "Ukraine",
    "IND": "Inde", "TCD": "Tchad", "VNM": "Viêt Nam", "COD": "RD Congo", "TGO": "Togo",
    "ARM": "Arménie", "MDG": "Madagascar", "PAK": "Pakistan", "TUN": "Tunisie", "COG": "Congo",
    "LBY": "Libye", "MLI": "Mali", "BFA": "Burkina Faso", "NER": "Niger", "MRT": "Mauritanie",
    "COM": "Comores", "TUR": "Turquie", "CHN": "Chine", "AFG": "Afghanistan",
    "PSE": "Territoires palestiniens", "SYR": "Syrie", "HTI": "Haïti", "KEN": "Kenya",
    "ETH": "Éthiopie", "JOR": "Jordanie", "IDN": "Indonésie", "PHL": "Philippines",
    "MEX": "Mexique", "BRA": "Brésil", "COL": "Colombie", "ZAF": "Afrique du Sud",
    "GAB": "Gabon", "MOZ": "Mozambique", "HTI ": "Haïti", "IRQ": "Irak", "SDN": "Soudan",
    "SSD": "Soudan du Sud", "CAF": "Centrafrique", "RWA": "Rwanda", "GHA": "Ghana",
    "MUS": "Maurice", "LKA": "Sri Lanka", "NPL": "Népal", "MMR": "Birmanie", "LAO": "Laos",
    "GEO": "Géorgie", "MDA": "Moldavie", "SRB": "Serbie", "ALB": "Albanie", "BIH": "Bosnie-Herzégovine",
    "VUT": "Vanuatu", "PNG": "Papouasie-Nouvelle-Guinée", "BDI": "Burundi", "DJI": "Djibouti",
    "YEM": "Yémen", "CUB": "Cuba", "ECU": "Équateur", "PER": "Pérou", "BOL": "Bolivie",
    "ARG": "Argentine", "CRI": "Costa Rica", "PAN": "Panama", "UGA": "Ouganda", "ZMB": "Zambie",
    "AGO": "Angola", "NAM": "Namibie", "BWA": "Botswana", "MWI": "Malawi", "ZWE": "Zimbabwe",
    "SLE": "Sierra Leone", "LBR": "Liberia", "GNB": "Guinée-Bissau", "CPV": "Cap-Vert",
    "GMB": "Gambie", "STP": "Sao Tomé-et-Principe", "GNQ": "Guinée équatoriale", "ERI": "Érythrée",
    "SYC": "Seychelles", "THA": "Thaïlande", "MNG": "Mongolie", "KGZ": "Kirghizistan",
    "TJK": "Tadjikistan", "KAZ": "Kazakhstan", "AZE": "Azerbaïdjan", "BLR": "Biélorussie",
    "MNE": "Monténégro", "MKD": "Macédoine du Nord", "XKX": "Kosovo", "IRN": "Iran",
}


def read(path: Path):
    with path.open(encoding="utf-8") as f:
        yield from csv.DictReader(f)


def build():
    data: dict = defaultdict(lambda: defaultdict(dict))
    names = {}
    for m, key in DAC2A.items():
        for r in read(RAW / f"dac2a_{m}.csv"):
            try:
                v = float(r["OBS_VALUE"])
            except ValueError:
                continue
            data[r["RECIPIENT"]][key][r["TIME_PERIOD"]] = round(v, 2)
            names[r["RECIPIENT"]] = r["Recipient"]
    for m, key in DAC3A.items():
        for r in read(RAW / f"dac3a_{m}.csv"):
            try:
                v = float(r["OBS_VALUE"])
            except ValueError:
                continue
            data[r["RECIPIENT"]][key][r["TIME_PERIOD"]] = round(v, 2)
            names[r["RECIPIENT"]] = r["Recipient"]

    def row(code, kind, region=""):
        d = data[code]
        return {
            "code": code,
            "nom": FR_NAMES.get(code, AGGREGATES.get(code, names.get(code, code))),
            "nom_ocde": names.get(code, code),
            "type": kind,
            "region": region,
            **{k: {y: d.get(k, {}).get(y) for y in YEARS}
               for k in list(DAC2A.values()) + list(DAC3A.values())},
        }

    iso = [c for c in data if len(c) == 3 and c.isalpha() and c.isupper() and c not in GROUP_ISO]
    ranked = sorted(iso, key=lambda c: -(data[c]["net"].get("2024") if data[c]["net"].get("2024") is not None else -1e9))
    top = ranked[:30]
    pays = []
    for rank, c in enumerate(ranked, 1):
        r = row(c, "pays", NOTED.get(c, ""))
        r["rang_2024_net"] = rank
        r["top30"] = c in top
        r["suivi"] = c in NOTED
        pays.append(r)
    for c in NOTED:
        if c not in data:
            pays.append({"code": c, "nom": FR_NAMES.get(c, c), "type": "pays", "region": NOTED[c],
                         "top30": False, "suivi": True, "absent_ocde": True})

    aggregates = [row(c, "agregat") for c in AGGREGATES if c in data]
    multilat = [row(c, "organisation") for c in data
                if c[0].isdigit()]
    multilat.sort(key=lambda r: -(r["net"].get("2024") or 0))

    # DAC1 : canaux, versements nets, USD et euros
    keep = {
        "1010": "APD totale",
        "1015": "APD bilatérale",
        "2000": "APD multilatérale (contributions)",
        "2102": "Institutions de l'UE",
        "2103": "Banque mondiale, IDA",
        "2104": "Autres Banque mondiale (BIRD, SFI, MIGA)",
        "2105": "Banques régionales de développement",
        "2101": "Agences de l'ONU",
        "2106": "Fonds pour l'environnement mondial",
        "2108": "Autres organisations multilatérales",
        "1820": "Réfugiés dans le pays donneur (coût en France)",
        "1500": "Bourses et coûts des étudiants en France",
        "1520": "dont coûts imputés des étudiants (écolage)",
        "1610": "Annulations et rééchelonnements de dette",
        "1100": "Aide budgétaire",
        "1300": "Projets",
        "1400": "Experts et assistance technique",
        "1200": "Contributions aux ONG et fonds dédiés",
        "1700": "Frais administratifs",
        "1906": "Pour mémoire : aide alimentaire d'urgence",
        "3400": "Instruments du secteur privé",
    }
    canaux = defaultdict(lambda: {"USD": {}, "EUR": {}})
    for r in read(RAW / "dac1_5y.csv"):
        if r["PRICE_BASE"] != "V" or r["Flow type"] != "Disbursements, net":
            continue
        unit = {"US dollar": "USD", "National currency": "EUR"}.get(r["Unit of measure"])
        if not unit or r["MEASURE"] not in keep:
            continue
        canaux[r["MEASURE"]][unit][r["TIME_PERIOD"]] = round(float(r["OBS_VALUE"]), 2)
    canaux_list = [{"code": k, "libelle": keep[k], "usd": canaux[k]["USD"], "eur": canaux[k]["EUR"]}
                   for k in keep if k in canaux]

    meta = {
        "titre": "Aide publique au développement de la France par pays et par canal",
        "extrait_le": "2026-12-02",
        "fuseau": "Europe/Paris",
        "source": "OCDE, API SDMX sans clé : DAC2A (versements par pays), DAC3A (engagements), DAC1 (canaux)",
        "api_exemple": "https://sdmx.oecd.org/public/rest/data/OECD.DCD.FSD,DSD_DAC2@DF_DAC2A,1.7/FRA..206.USD.V?startPeriod=2020&endPeriod=2024&format=csvfilewithlabels",
        "unite_pays": "millions de dollars US courants",
        "unite_canaux": "millions (USD et euros courants)",
        "definitions": {
            "net": "Versements nets d'APD (mesure 206) : versements bruts moins remboursements de prêts. Peut être négatif.",
            "brut": "Versements bruts d'APD (mesure 240).",
            "dons": "Dons versés (mesure 201). Inclut des coûts dépensés en France (écolage, bourses).",
            "prets_bruts": "Prêts d'APD versés, bruts (mesure 204).",
            "remboursements": "Remboursements de prêts reçus par la France (mesure 205).",
            "multilateral_impute": "Part de la contribution française aux organisations multilatérales imputée au pays (mesure 106). Ce n'est pas un versement bilatéral.",
            "humanitaire": "Aide humanitaire (mesure 216), incluse dans le net.",
            "engagements": "APD engagée (DAC3A, mesure 305) : promesses de l'année, pas versements.",
            "engagements_prets": "Prêts d'APD engagés (DAC3A, mesure 304).",
        },
        "precautions": [
            "Les versements par pays sont en dollars : l'OCDE ne publie pas DAC2A en euros.",
            "Un net négatif signifie que les remboursements de prêts dépassent les nouveaux versements.",
            "Les dons comptent des coûts dépensés en France (étudiants, réfugiés), qui ne quittent pas le pays.",
            "Wallis-et-Futuna, collectivité française, figure parmi les receveurs d'APD selon l'OCDE.",
            "ACP et PMA sont des regroupements, exclus du classement par pays.",
        ],
    }
    return {"meta": meta, "pays": pays, "agregats": aggregates,
            "organisations": multilat, "canaux": canaux_list, "top30": top}


def write(payload):
    out = ROOT / "data" / "aide-par-pays.json"
    out.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    csv_path = ROOT / "data" / "aide-par-pays.csv"
    cols = ["code", "nom", "region", "rang_2024_net", "top30", "suivi"]
    measures = list(DAC2A.values()) + list(DAC3A.values())
    with csv_path.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(cols + [f"{m}_{y}" for m in measures for y in YEARS])
        for r in payload["pays"]:
            if r.get("absent_ocde"):
                continue
            w.writerow([r.get(c, "") for c in cols] +
                       [("" if r[m][y] is None else r[m][y]) for m in measures for y in YEARS])
    return out, csv_path


if __name__ == "__main__":
    payload = build()
    j, c = write(payload)
    top = payload["top30"]
    print("pays", len(payload["pays"]), "agregats", len(payload["agregats"]),
          "organisations", len(payload["organisations"]), "canaux", len(payload["canaux"]))
    for i, code in enumerate(top[:10], 1):
        r = next(p for p in payload["pays"] if p["code"] == code)
        print(i, r["nom"], r["net"]["2024"], r["brut"]["2024"], r["dons"]["2024"], r["prets_bruts"]["2024"])
    print(j, c)
