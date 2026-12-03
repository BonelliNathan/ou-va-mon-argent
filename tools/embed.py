#!/usr/bin/env python3
"""Régénère sources.json, index.html et SOURCES.md.

- index.html : vue graphique simplifiée (données : data/vue-ensemble.json, recopiées dans la page).
- SOURCES.md : feuille de route unique pour les prochains agents (sources examinées, à creuser, étapes, journal).
- sources.json : la donnée machine derrière SOURCES.md.

Ordre conseillé : python3 tools/build_aides.py && python3 tools/build_vue.py && python3 tools/embed.py
"""
from __future__ import annotations
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(__file__).resolve().parent))

from data_apd_ue import sources as s1
from data_defense_sante import sources as s2
from data_achats_subv_aides import sources as s3
from data_reste import CATEGORIES, CHINA, TROUS, sources as s4
from data_intl import CATEGORIES_INTL, all_sources as s5
from data_local import sources as s6
from roadmap import A_CREUSER, ETAPES, JOURNAL, TROUS_INTL, PATCHES

DATE = "2 décembre 2026"
TZ = "Europe/Paris"


def fiab(s):
    if s.get("fiabilite"):
        return s["fiabilite"]
    return "vérifié" if s["verified"] else "non vérifié"


def catalog():
    sources = s1() + s2() + s3() + s4() + s5() + s6()
    for s in sources:
        s.update(PATCHES.get(s["id"], {}))
        s.setdefault("verifie_le", "2026-12-03")
        s.setdefault("api_detail", "")
        s.setdefault("api_example", "")
        s.setdefault("unverified_reason", "")
        s.setdefault("figure", "")
        s.setdefault("feeds", "")
        s.setdefault("history", "")
        s.setdefault("update", "")
        s.setdefault("format", "")
        s.setdefault("licence", "")
        s["fiabilite"] = fiab(s)
    ids = [s["id"] for s in sources]
    assert len(ids) == len(set(ids)), "id en double"
    trous = [dict(t) for t in TROUS]
    by = {t["poste"]: t for t in trous}
    for t in TROUS_INTL:
        if t["poste"] in by:
            by[t["poste"]].update(t)
        else:
            trous.append(t)
    return {
        "titre": "Catalogue des sources — dépenses publiques françaises",
        "generated": "2026-12-02",
        "timezone": TZ,
        "generated_label": DATE,
        "categories": CATEGORIES + CATEGORIES_INTL,
        "sources": sources,
        "china": CHINA,
        "trous": trous,
    }


def write_json(data):
    (ROOT / "sources.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def write_index():
    vue = json.loads((ROOT / "data" / "vue-ensemble.json").read_text(encoding="utf-8"))
    t1 = (ROOT / "tools" / "index.template.part1.html").read_text(encoding="utf-8")
    t2 = (ROOT / "tools" / "index.template.part2.html").read_text(encoding="utf-8")
    blob = json.dumps(vue, ensure_ascii=False).replace("</", "<\\/")
    (ROOT / "index.html").write_text(t1.replace("__VUE_JSON__", blob) + t2, encoding="utf-8")


def cell(x):
    return str(x).replace("|", "/").replace("\n", " ")


def write_sources_md(data):
    cats = {c["id"]: c["label"] for c in data["categories"]}
    S = data["sources"]
    n_new = sum(1 for s in S if s.get("montant") is not None and "nature" in s)
    L = [
        "# SOURCES — feuille de route du projet",
        "",
        f"Mis à jour le {DATE} ({TZ}). Fichier unique à lire en premier par tout agent ou contributeur qui reprend le projet.",
        "",
        "## Comment ce dépôt est organisé",
        "",
        "- `index.html` : vue graphique simplifiée de « où va l'argent ». Aucune liste de sources : chaque chiffre porte seulement son année, le nom court de sa source et un badge de fiabilité.",
        "- `SOURCES.md` (ce fichier) : ce qui a été examiné, ce qui reste à creuser, les prochaines étapes et le journal des modifications.",
        "- `sources.json` : la même information pour un programme (un objet par source). Ne pas éditer à la main : modifier `tools/data_*.py` ou `tools/roadmap.py`, puis relancer `tools/embed.py`.",
        "- `data/` : tableaux de chiffres (`aide-par-pays.json/.csv`, `afd-concours-2024.json`, `vue-ensemble.json`) et extractions brutes dans `data/raw/`.",
        "- `docs/aides-internationales.md` : inventaire de tous les flux vers d'autres États et organisations.",
        "- `docs/trous-et-pistes.md` : couverture par poste et façons de combler.",
        "",
        "Règles : un chiffre sans source n'est pas écrit ; séparer brut et net, engagements et versements, prêts, dons et annulations ; tout lien est testé avec curl et le résultat noté ; « non vérifié » quand le montant n'a pas été relu dans le document.",
        "",
        "## Ce qui a été examiné",
        "",
        f"{len(S)} sources, {len(data['categories'])} postes. Fiabilité : vérifié = lien testé et chiffre relu ; partiel = lien testé, chiffre ou périmètre à confirmer ; non vérifié = lien bloqué ou chiffre repris d'une recherche web.",
        "",
        "| Source | Poste(s) | Accès | Test (2 déc. 2026) | Fiabilité |",
        "|---|---|---|---|---|",
    ]
    for s in S:
        acc = "API" if s["api"] else "téléchargement"
        L.append(f"| [{cell(s['name'])}]({s['url']}) | {cell(', '.join(cats[c] for c in s['categories']))} | {acc} ({cell(s.get('format',''))}) | {cell(s.get('test',''))} | {s['fiabilite']} |")
    L += ["", "## À creuser", ""]
    L += [f"- {x}" for x in A_CREUSER]
    L += ["", "## Prochaines étapes", ""]
    L += [f"{i}. {x}" for i, x in enumerate(ETAPES, 1)]
    L += ["", "## Journal des modifications", "", "Ajouter une ligne datée (heure de Paris) à chaque passage.", ""]
    L += [f"- **{d}** — {x}" for d, x in JOURNAL]
    L += ["", "## Fiches détaillées", "",
          "Une fiche par source (ex-`docs/sources.md`, fusionné ici). Facilité de récupération : 1 = PDF ou accès bloqué, 5 = API ouverte sans clé.", ""]
    for s in S:
        L += [f"### {s['name']}", "", f"- **id :** `{s['id']}`", f"- **URL :** {s['url']}",
              f"- **Poste(s) :** {', '.join(cats[c] for c in s['categories'])}",
              f"- **Périmètre :** {s['scope']}",
              f"- **API :** {'oui' if s['api'] else 'non'}. {s.get('api_detail','')}".rstrip()]
        if s.get("api_example"):
            L += ["- **Exemple d'appel :**", "", "```bash", s["api_example"], "```", ""]
        L += [f"- **Format :** {s.get('format','')}", f"- **Licence :** {s.get('licence','')}"]
        if s.get("history"):
            L.append(f"- **Historique :** {s['history']}")
        if s.get("update"):
            L.append(f"- **Mise à jour :** {s['update']}")
        L += [f"- **Facilité :** {s.get('ease','')}/5", f"- **Test du {DATE} :** {s.get('test','')}", f"- **Fiabilité :** {s['fiabilite']}"]
        if s.get("montant"):
            L.append(f"- **Dernier montant :** {s['montant']} ({s.get('annee','')}) ; nature : {s.get('nature','')} ; mesure : {s.get('mesure','')} ; détail par pays : {s.get('par_pays','')}")
        if s.get("figure"):
            L.append(f"- **Chiffres relevés :** {s['figure']}")
        if s.get("unverified_reason"):
            L.append(f"- **Limites :** {s['unverified_reason']}")
        L += [f"- **Alimente :** {s.get('feeds','')}", ""]
    (ROOT / "SOURCES.md").write_text("\n".join(L) + "\n", encoding="utf-8")
    (ROOT / "docs" / "sources.md").write_text(
        "# Sources\n\nCe fichier a été fusionné dans [`SOURCES.md`](../SOURCES.md) le 2 décembre 2026. Les fiches détaillées sont en fin de ce fichier.\n",
        encoding="utf-8")


if __name__ == "__main__":
    data = catalog()
    write_json(data)
    write_index()
    write_sources_md(data)
    S = data["sources"]
    print(f"{len(S)} sources, {sum(s['api'] for s in S)} avec API, "
          f"{sum(s['fiabilite'] == 'non vérifié' for s in S)} non vérifiées, {len(data['categories'])} postes")
