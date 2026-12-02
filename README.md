# Dépenses de l'État — catalogue des sources

Petit site statique pour prévisualiser les sources publiques qui permettraient de montrer où va l'argent public français, année après année, et d'alimenter un futur simulateur.

Ce dépôt n'est pas le site final. C'est un inventaire vérifié le 2 décembre 2026 (Europe/Paris) : liens testés, API, formats, licences, trous, et le cas particulier de l'aide à la Chine.

## Ouvrir la page

Aucun outil de construction n'est nécessaire, aucun réseau non plus.

- Double-cliquer sur `index.html`, ou
- Dans un terminal : `xdg-open index.html` (Linux) / `open index.html` (macOS)

Les données sont dans `sources.json` et aussi recopiées dans la page, pour qu'elle s'ouvre en `file://` sans serveur. Si vous modifiez uniquement `sources.json`, relancez `python3 tools/embed.py` pour remettre à jour la copie dans `index.html` et la fiche `docs/sources.md`.

## Contenu

- `index.html` — catalogue filtrable par poste de dépense, avec recherche, badge de facilité (1 à 5), présence d'une API, format, licence, historique, lien, résultat du test, et un badge « non vérifié » quand c'est le cas.
- `sources.json` — les mêmes données, lisibles par un programme.
- `docs/sources.md` — une fiche par source, avec l'exemple d'appel `curl` réellement lancé.
- `docs/trous-et-pistes.md` — ce qui est bien couvert, ce qui reste opaque, et comment combler (jaunes, Cour des comptes, questions parlementaires, CADA).

58 sources, 13 postes de dépense.

## Deux précautions

1. **Le budget de l'État n'est pas « toutes les dépenses publiques ».** En 2024, les administrations publiques ont dépensé 1 672 Md€ (57 % du PIB). Les retraites et la santé, les deux plus gros postes, sont surtout portés par la Sécurité sociale, pas par le budget voté au Parlement pour l'État.

2. **Un chiffre sans source n'a pas été écrit.** Un badge « non vérifié » signifie que le lien a été bloqué aux robots (403), que la connexion sécurisée a échoué, que l'API n'a pas répondu, ou que le montant vient d'une recherche web et doit être relu dans le document avant publication.

## Licence des données

La plupart des jeux français sont en Licence Ouverte Etalab 2.0 : réutilisation libre, y compris commerciale, à condition de citer la source et la date de mise à jour, et de ne pas donner l'impression d'un site officiel. Les conditions de l'OCDE, d'Eurostat, du SIPRI et des sources secondaires sont à lire sur chaque fiche.
