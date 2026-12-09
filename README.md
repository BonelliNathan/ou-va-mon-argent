# Dépenses de l'État — où va l'argent public

Prototype statique pour montrer où va l'argent public français et préparer un futur simulateur. État au 2 décembre 2026 (Europe/Paris). Les chiffres affichés sont les premiers trouvés : ils seront affinés.


## 🎨 Design system (à respecter par tout agent)

Projet **« Où va mon argent »**. Toute modification visuelle de `app/` suit **[docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md)** :
tokens dans `app/src/styles/tokens.css` (seule source de vérité), composants `ui-*`, règles responsive et
d'accessibilité, checklist en fin de document. Journal des boucles de refonte : [docs/challenge-design.md](docs/challenge-design.md).
Vérifier avec `cd app && npm run build && npm run check:visual` et `node scripts/a11y-check.mjs`.

## Trois fichiers, trois rôles

| Fichier | Pour qui | Contenu |
|---|---|---|
| `index.html` | le lecteur | Vue graphique simplifiée : budget de l'État par mission, toutes les administrations par fonction, aides et transferts vers l'étranger (par canal, par pays, hors aide au développement). Chaque chiffre porte son année, le nom court de sa source et un badge de fiabilité. Pas de catalogue. |
| `SOURCES.md` | le prochain agent ou contributeur | Feuille de route unique : sources examinées (lien, API ou téléchargement, résultat du test, date, fiabilité), ce qui reste à creuser, prochaines étapes, journal des modifications, puis une fiche détaillée par source. À lire en premier. |
| `sources.json` | un programme | La donnée machine derrière `SOURCES.md` (88 sources, 15 postes). |

Autres fichiers :

- `data/aide-par-pays.json` et `.csv` : aide de la France par pays, 2020-2024 (OCDE), net, brut, dons, prêts, remboursements, multilatéral imputé, humanitaire, engagements.
- `data/afd-concours-2024.json` : financements signés par l'AFD en 2024, par pays, prêts et subventions.
- `data/vue-ensemble.json` : les chiffres affichés par `index.html`.
- `data/raw/` : extractions brutes (OCDE, Eurostat, loi de finances) pour refaire les calculs.
- `docs/aides-internationales.md` : inventaire de toutes les aides et transferts vers d'autres États et organisations.
- `docs/trous-et-pistes.md` : couverture par poste et façons de combler.
- `docs/sources.md` : renvoie vers `SOURCES.md` (fusionné).

## Ouvrir la page

Aucun outil ni réseau nécessaire : double-cliquer sur `index.html` (les données sont recopiées dans la page, elle s'ouvre en `file://`). Survoler une barre affiche une explication.

## Site React (`app/`) : construire, vérifier, publier

```bash
cd app && npm ci && npm run build   # tsc + vite + pré-rendu : app/dist/ (15 pages HTML lisibles sans JavaScript)
```

- Adresse publique et sous-dossier dans **une seule** constante : `app/site.config.mjs`
  (`SITE_URL`, par défaut `https://bonellinathan.github.io/ou-va-mon-argent` ; `BASE_PATH`, par défaut `/`).
  Surcharge : `SITE_URL=https://mon-domaine.fr BASE_PATH=/ npm run build`.
- Le build produit aussi `sitemap.xml`, `robots.txt` (moteurs et robots IA autorisés), `llms.txt`, `llms-full.txt`,
  une version `index.md` de chaque page, `404.html` et les CSV de `/donnees/`.
- Publication (non activée) : n'importe quel hébergeur statique sert `app/dist/`. Pour GitHub Pages en sous-dossier,
  construire avec `BASE_PATH=/ou-va-mon-argent/` puis publier `dist/` (Settings → Pages). Ensuite : Google Search Console
  et Bing Webmaster Tools, envoi du sitemap.
- SEO, référencement IA et accessibilité (état RGAA) : `docs/seo-a11y.md`.

## Simulateur « Mon argent »

Le bouton **« Où va mon argent ? »** de l'en-tête mène au simulateur (`#argent`), qui permet de saisir son impôt sur le revenu, ou son salaire brut avec sa
situation, et répartit ce montant entre les missions du budget général de l'État 2026 (état B de la LFI 2026, hors
remboursements et dégrèvements). C'est une convention de prorata, expliquée dans
**[docs/methode-mon-argent.md](docs/methode-mon-argent.md)**. Calcul dans le navigateur, rien n'est envoyé.
Données sources : `data/simulateur/` ; génération : `python3 tools/build_simulateur.py` ; tests de l'impôt :
`cd app && npm test`.

## Connecteurs (pas d'IA en live)

```bash
python3 -m connectors list
python3 -m connectors ofgl --since 2024
python3 -m connectors all --since 2024
python3 api/serve.py   # http://127.0.0.1:8765/ lecture seule
#  /health  /recap  /dette  /dette/detenteurs  /dette/interets  /niches  /deputes?groupe=RN&q=  /deputes/PA793214
#  /eurodeputes?groupe=PPE&q=  /eurodeputes/<id>   élus français au Parlement européen (app/src/data/eurodeputes.json)
#  /eurodeputes?groupe=PPE&q=  /eurodeputes/<id>   élus français au Parlement européen (app/src/data/eurodeputes.json)
#  (plus communes, APD, marchés — voir la docstring de api/serve.py)
#  /deputes : lignes HATVP par année dans `ht` (app/public/deputes-declarations.json), sièges vacants dans `vacants`
```

Détail : `connectors/README.md`. Journal de challenge : `docs/challenge-voix-haute.md`.

## Mettre à jour

```bash
python3 tools/build_aides.py   # data/aide-par-pays.* depuis data/raw/
python3 tools/build_vue.py     # data/vue-ensemble.json
python3 tools/embed.py         # sources.json, index.html, SOURCES.md
```

Les sources se modifient dans `tools/data_*.py`, la feuille de route dans `tools/roadmap.py`. Ajouter une ligne au journal de `SOURCES.md` (via `roadmap.py`) à chaque passage.

## Deux précautions

1. **Le budget de l'État n'est pas « toutes les dépenses publiques ».** En 2024, les administrations publiques ont dépensé 1 671,8 Md€ (Eurostat). Retraites et santé sont surtout portées par la Sécurité sociale.
2. **Un chiffre sans source n'est pas écrit.** Le badge « non vérifié » signale un lien bloqué ou un montant repris d'une recherche web, à relire avant publication. Brut et net, engagements et versements, prêts, dons et annulations sont toujours distingués.

## Licence des données

La plupart des jeux français sont en Licence Ouverte Etalab 2.0 (citer la source et la date). Conditions de l'OCDE, d'Eurostat et des sources secondaires : voir chaque fiche dans `SOURCES.md`.
