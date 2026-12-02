#!/usr/bin/env python3
"""Optionnel : régénère sources.json, index.html et docs/sources.md. Le site s'ouvre sans cette étape."""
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

DATE = "2 décembre 2026"
TZ = "Europe/Paris"

def catalog():
    sources = s1() + s2() + s3() + s4()
    ids = [s["id"] for s in sources]
    assert len(ids) == len(set(ids)), "id en double"
    return {
        "titre": "Catalogue des sources — dépenses publiques françaises",
        "generated": "2026-12-02",
        "timezone": TZ,
        "generated_label": DATE,
        "categories": CATEGORIES,
        "sources": sources,
        "china": CHINA,
        "trous": TROUS,
    }

def write_json(data):
    path = ROOT / "sources.json"
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return path

def write_index(data):
    tmpl = (ROOT / "tools" / "index.template.html").read_text(encoding="utf-8")
    html = tmpl.replace("__EMBEDDED_JSON__", json.dumps(data, ensure_ascii=False))
    path = ROOT / "index.html"
    path.write_text(html, encoding="utf-8")
    return path

def write_sources_md(data):
    lines = [
        "# Sources, fiche par fiche",
        "",
        f"Inventaire établi le {DATE} ({TZ}). Chaque entrée reprend le lien testé, le périmètre, l'API, un exemple d'appel quand il a été lancé, le format, la licence, l'historique, la facilité de récupération (1 = PDF ou accès restreint, 5 = API ouverte sans clé) et les limites connues.",
        "",
        f"{len(data['sources'])} sources, réparties en {len(data['categories'])} postes de dépense. Quand un test a échoué (403, TLS, 500) ou qu'un chiffre n'a pas été relu dans le document, c'est écrit.",
        "",
    ]
    by_cat = {c["id"]: c["label"] for c in data["categories"]}
    for s in data["sources"]:
        cats = ", ".join(by_cat[c] for c in s["categories"])
        lines += [f"## {s['name']}", ""]
        lines += [f"- **URL :** {s['url']}"]
        lines += [f"- **Poste(s) :** {cats}"]
        lines += [f"- **Périmètre :** {s['scope']}"]
        lines += [f"- **API :** {'oui' if s['api'] else 'non'}. {s['api_detail']}"]
        if s.get("api_example"):
            lines += ["- **Exemple d'appel :**", "", "```bash", s["api_example"], "```", ""]
        lines += [f"- **Format :** {s['format']}"]
        lines += [f"- **Licence :** {s['licence']}"]
        lines += [f"- **Historique :** {s['history']}"]
        lines += [f"- **Mise à jour :** {s['update']}"]
        lines += [f"- **Facilité de récupération :** {s['ease']}/5"]
        lines += [f"- **Test du {DATE} :** {s['test']}"]
        if not s["verified"]:
            lines += [f"- **Non vérifié :** {s['unverified_reason']}"]
        if s.get("figure"):
            lines += [f"- **Chiffre récent :** {s['figure']}"]
        lines += [f"- **Alimente quelle partie du site :** {s['feeds']}"]
        limit = s["unverified_reason"] or "Voir le test et le périmètre ci-dessus."
        lines += [f"- **Limites :** {limit}", ""]
    path = ROOT / "docs" / "sources.md"
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return path

if __name__ == "__main__":
    data = catalog()
    write_json(data)
    write_index(data)
    write_sources_md(data)
    n = len(data["sources"])
    nv = sum(1 for s in data["sources"] if not s["verified"])
    api = sum(1 for s in data["sources"] if s["api"])
    print(f"{n} sources, {api} avec API, {nv} non vérifiées, {len(data['categories'])} postes")
