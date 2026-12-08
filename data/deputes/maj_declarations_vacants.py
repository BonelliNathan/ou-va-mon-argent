#!/usr/bin/env python3
"""Met à jour seulement les déclarations HATVP et les sièges vacants de app/src/data/deputes.json.

À utiliser quand le cache complet de build_deputes.py manque (questions, répertoire des élus…) : le reste des données est conservé.
Fichiers lus dans data/raw/deputes/ (ignoré par git) :
- declarations.xml : https://www.hatvp.fr/livraison/merge/declarations.xml (fichier fusionné HATVP)
- amo30.zip : https://data.assemblee-nationale.fr/static/openData/repository/17/amo/tous_acteurs_mandats_organes_xi_legislature/AMO30_tous_acteurs_tous_mandats_tous_organes_historique.json.zip
Usage : python3 data/deputes/maj_declarations_vacants.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from extra import cle_nom, lire_hatvp, lire_sieges_vacants  # noqa: E402
from sorties import RACINE, SORTIE_PAGE, ecrire_sorties  # noqa: E402

CACHE = RACINE / "data/raw/deputes"


def main() -> None:
    donnees = json.loads(SORTIE_PAGE.read_text(encoding="utf-8"))
    declarations = lire_hatvp(CACHE / "declarations.xml")
    for depute in donnees["deputes"]:
        depute["ht"] = declarations.get(cle_nom(depute["prenom"], depute["nom"]), [])
    donnees["vacants"] = lire_sieges_vacants(CACHE / "amo30.zip", donnees["meta"]["genere"])
    ecrire_sorties(donnees)
    avec_lignes = sum(1 for d in donnees["deputes"] if d["ht"])
    print(f"{avec_lignes} députés avec des lignes HATVP, {len(donnees['vacants'])} sièges vacants", file=sys.stderr)


if __name__ == "__main__":
    main()
