"""Écriture des fichiers de la page Députés.

- app/src/data/deputes.json : données légères, embarquées dans le code de la page.
- app/public/deputes.json : même contenu, pour l'API locale et le téléchargement.
- app/public/deputes-declarations.json : lignes HATVP par identifiant, chargées à l'ouverture d'une fiche.
"""
from __future__ import annotations

import json
from pathlib import Path

RACINE = Path(__file__).resolve().parents[2]
SORTIE_PAGE = RACINE / "app/src/data/deputes.json"
SORTIE_PUBLIQUE = RACINE / "app/public/deputes.json"
SORTIE_DECLARATIONS = RACINE / "app/public/deputes-declarations.json"


def _json(valeur) -> str:
    return json.dumps(valeur, ensure_ascii=False, separators=(",", ":"))


def separer_declarations(donnees: dict) -> tuple[dict, dict[str, list]]:
    """(données sans les lignes HATVP, {id: lignes HATVP}). Les députés sans ligne ne figurent pas dans le second."""
    declarations = {d["id"]: d["ht"] for d in donnees["deputes"] if d.get("ht")}
    legeres = {**donnees, "deputes": [{k: v for k, v in d.items() if k != "ht"} for d in donnees["deputes"]]}
    return legeres, declarations


def ecrire_sorties(donnees: dict) -> None:
    legeres, declarations = separer_declarations(donnees)
    SORTIE_PUBLIQUE.parent.mkdir(parents=True, exist_ok=True)
    for chemin, contenu in ((SORTIE_PAGE, legeres), (SORTIE_PUBLIQUE, legeres), (SORTIE_DECLARATIONS, declarations)):
        chemin.write_text(_json(contenu), encoding="utf-8")
