<!-- Copie de la ligne directrice suivie depuis le début du projet (décembre 2026). À respecter par tout agent. -->
# Projet web de données publiques (attentes de Nathan)

Skill générique, réutilisable par n’importe quel assistant. Il capitalise les consignes données sur le projet « Où va mon argent » (décembre 2026) et s’applique à tout site ou app similaire : données publiques, chiffres sourcés, explication simple, éventuellement un simulateur personnel.

## 1. Attentes

### Produit
- **Complet et simple à la fois.** Un mode simplifié d’abord, un mode détaillé pour qui veut fouiller. L’accueil n’est pas une rubrique secondaire : c’est une page classique qui explique le concept et pose quelques chiffres clés, chacun sourcé, pour introduire.
- **Un exemple dans la briefing n’est jamais le périmètre.** Si Nathan cite un cas (« l’aide à la Chine »), ratisser toute la famille (tous les pays, tous les canaux, toutes les organisations pertinentes). Penser aussi à l’échelle européenne quand le sujet est français (budget de l’UE, participation de la France).
- **Le simulateur, s’il y en a un, n’est pas la page d’accueil.** Il doit toutefois être parmi les premiers boutons (« Où va mon argent ? » ou équivalent) et tenir la promesse du site : à partir de ce que la personne paie (impôt, ou salaire brut + situation), montrer où va *son* argent.
- **La page publique n’est pas un catalogue de sources.** Les sources et la feuille de route vivent dans un document à part, tenu à jour pour les prochains agents.
- Les cartes sont bienvenues quand elles organisent. Une mise en ligne trop plate (« tout sur une ligne ») devient vite peu lisible. Priorité : **simplement compréhensible, visuellement pas complexe**.

### Données
- Aucun chiffre inventé. Chaque montant affiché a une **source**, une **année**, et une mention de fiabilité s’il y a doute.
- Se concentrer sur **ce que la personne concernée paie, directement ou indirectement**. Ne jamais laisser croire qu’un montant sort de sa poche s’il n’en sort pas (exemple : un flux d’une organisation internationale, sauf si l’impôt finance cette organisation — et alors le dire clairement).
- Données « béton ». Les rafraîchir par des connecteurs ou des API que Nathan peut lancer lui-même, pas par un agent IA en direct. Le scraping n’est qu’un dernier recours.
- On peut partir de premiers chiffres trouvés et affiner ensuite, mais le provisoire doit rester sourcé et assumé.

### Design et mouvement
- Agréable, ergonomique, lisible, responsive (il teste souvent sur mobile). Rien ne dépasse.
- Beau et un peu vivant, avec un **cachet** et une identité liée au sujet — pas un rendu « AI slop » (voir le skill `design-anti-ai-slop` s’il est disponible). Une animation signature suffit ; elle doit être légère, en CSS de préférence, et respectueuse de `prefers-reduced-motion`.
- Soigner les finitions : vide sous un titre, bas d’un composant mal cadré, légendes au mauvais endroit. **Les légendes de graphes vont au-dessus**, pas en dessous.
- Tenir un **design system** (tokens, composants, règles) que tout agent suivant devra respecter.

### Référencement et accès
- SEO, référencement par les IA (pages lisibles sans JS, `llms.txt`, métadonnées, sources citables) et accessibilité (handicaps, clavier, contrastes, thèmes clair et sombre) sont des exigences produit, pas une couche optionnelle en fin de course.

### Méthode
- **Quand Nathan donne une durée** : l’utiliser vraiment, comme un développeur sur ce créneau. Boucler : faire → challenger à voix haute (pour qu’il voie le raisonnement) → corriger → recommencer. Pas une passe de cinq minutes.
- **Quand il dit d’arrêter de boucler** : terminer les tâches en cours, livrer un résumé du fait et de ce qui reste pour la prochaine boucle, puis s’arrêter.
- Envoyer des **captures au fur et à mesure** d’un travail visuel, pas seulement à la fin.
- Toute refonte ou tout changement de bibliothèque se livre avec un **avant / après** (écrans + poids + scores). Si le gain ne vaut pas le coût ou casse l’affichage, revenir en arrière.
- Commits **très atomiques**. Repo d’abord en local si le dépôt public n’existe pas encore ; publication sur *son* compte quand il le crée ou l’autorise.
- **Ne rien envoyer, publier, ni faire facturer** sans son accord explicite. Lui expliquer les réglages à sa charge (Pages, Search Console, pub, domaine) plutôt que de les forcer. S’il n’a pas accès sur le moment, mettre cette sous-tâche en pause et continuer le reste.
- Pas de force-push ni de réécriture d’historique sans OK explicite.
- S’il demande un avis : le donner franchement, éventuellement avec une note, et dire ce qu’on aurait gardé.
- Répondre en français, résultat d’abord, phrases courtes, jargon expliqué.

### Publication et monétisation
- Préférer les options gratuites tant qu’il n’a pas demandé un service payant.
- S’il veut rémunérer un site tout en le laissant gratuit pour le lecteur (publicités, etc.) : comparer les fournisseurs, la densité d’encarts, l’effet sur la perf et le fond éditorial, et estimer le revenu **avant** d’intégrer quoi que ce soit. Rien n’est branché sans son feu vert.

## 2. Checklist de démarrage

1. Relire ce skill, le brief du message, et les documents déjà produits (README, design system, sources, méthode).
2. Reformuler le périmètre **plus large** que les exemples cités ; lister les angles souvent oubliés (échelle européenne, qui paie vraiment, modes simple / détaillé, accueil d’introduction).
3. Inventorier les sources : lien, licence, API ou téléchargement, fiabilité, date, trous. Tenir cette feuille de route à part du site public.
4. Proposer (ou reprendre) une identité visuelle liée au sujet, en 2 directions max, avec une maquette capturée — avant d’enchaîner les composants.
5. Écrire les tokens et un début de design system avant d’embellir.
6. Trancher l’architecture : pages statiques pré-rendues de préférence, calculs sensibles dans le navigateur si les données ne doivent pas quitter la machine, connecteurs pour le rafraîchissement.
7. Si un simulateur est prévu : le concevoir comme un accès précoce, **pas** comme l’accueil ; documenter les conventions de calcul (prorata, ce qui n’est pas estimé).
8. Confirmer avec Nathan avant toute publication, tout service payant, tout envoi extérieur, tout changement d’historique git.
9. S’il donne une durée : planifier des boucles de travail + challenge + captures jusqu’à la fin du créneau, sauf s’il dit d’arrêter.

## 3. Checklist de vérification (avant chaque livraison)

À faire vraiment, pas « en principe ». Une case non testée = non livrée.

**Fond**
- [ ] Chaque chiffre visible a une source, une année, et n’est pas inventé.
- [ ] Le texte dit clairement ce que la personne paie, directement ou indirectement ; aucun montant n’est présenté comme « sorti de notre poche » s’il n’en sort pas.
- [ ] L’accueil introduit le concept avec quelques chiffres clés sourcés ; le simulateur, s’il existe, n’est pas l’accueil mais reste facile à joindre.
- [ ] Les modes simple et détaillé tiennent leurs promesses (abordable / fouillable).
- [ ] Les angles demandés sont couverts (y compris l’échelle européenne, le cas échéant).
- [ ] La feuille de route des sources est à jour, séparée du HTML public.

**Affichage**
- [ ] Captures relues à l’œil (mobile et bureau, clair et sombre) : rien ne dépasse, rien n’est coupé, aucun écran vide sous le titre, aucun composant mal cadré (bords, fonds, dentelés).
- [ ] Légendes de graphes **au-dessus** du graphique.
- [ ] Graphes : valeurs négatives, libellés longs, zoom, chevauchements, infos-bulles qui ne masquent pas le voisinage.
- [ ] Identité respectée ; marqueurs « AI slop » contrôlés.

**Interaction et perf**
- [ ] **Test anti-à-coups** : cliquer et toucher les zones interactives (onglets, boutons, infos-bulles, bascules, liens internes). Noter tout saut, scintillement, décalage de mise en page, ou chargement tardif qui « reclique » le placement (soulignages, polices, graphes). Corriger avant de livrer.
- [ ] `prefers-reduced-motion` respecté. L’élément LCP n’est jamais transparent. CLS proche de 0.
- [ ] Si on a changé une bibliothèque, un graphe, ou le mouvement : **avant / après** en captures, plus poids JS et scores. Revenir en arrière si le gain ne vaut pas le coût ou si l’affichage régresse.

**Qualité**
- [ ] Accessibilité : 0 violation significative en thème clair **et** sombre ; focus clavier visible ; zoom 200 % / 400 % sur les parcours clés si le sujet s’y prête.
- [ ] Lighthouse (ou équivalent) mobile et bureau, sur un build frais, pas sur un aperçu périmé.
- [ ] SEO et citation par les IA : titres, descriptions, pages lisibles sans JavaScript, sitemap / robots / `llms.txt` si le site est public.
- [ ] Tests automatiques du projet au vert (calculs, visuel d’overflow, a11y).
- [ ] Rien n’a été publié, envoyé, ni facturé sans accord. Commits atomiques.

## 4. Pièges déjà rencontrés

- Prendre un exemple du brief pour le tout (une aide, un pays, une rubrique) et en faire l’accueil ou le cœur du site.
- Mettre le simulateur en page d’accueil, ou ouvrir le site sur une rubrique secondaire au lieu d’une introduction sourcée.
- Mélanger le catalogue des sources et la vue grand public.
- Laisser croire qu’un financement international sort de la poche du contribuable, sans tracer le lien (impôt → organisation → dépense).
- Oublier l’Europe (budget, contribution, réutilisation éventuelle des fonds).
- Passer trop vite quand un temps a été donné ; ou, à l’inverse, continuer à boucler après « arrête de boucler, fais un résumé ».
- Livrer un visuel sans captures intermédiaires, ou un changement de bibliothèque sans avant / après — puis découvrir trop tard un soulignage mal calé, un graphe illisible, ou un à-coup au clic.
- Se fier à un test d’overflow vert alors que les graphes sont vides (reset CSS sur les SVG, conteneur à 0 px). **Toujours ouvrir les PNG.**
- Masquer un débordement avec `overflow-x: hidden` au lieu de le corriger.
- Relire un ancien build (`vite preview` lancé trop tôt). Reconstruire et servir un serveur frais, comparer le hash du bundle.
- Bibliothèques d’animation ou d’annotation qui mesurent avant le chargement des polices, retardent le LCP, ou alourdissent beaucoup le JS. Préférer le CSS ; retirer si le coût dépasse le gain.
- Défauts typiques des graphes « tout faits » : valeur négative sans barre, graduations bizarres, chiffres qui se chevauchent, légendes minuscules en dessous, infos-bulles qui mangent les barres voisines.
- Ranger les données en ligne unique « pour faire plus simple » alors que des cartes seraient plus claires.
- Élément LCP rendu transparent « pour une belle ouverture ».
- Publier, activer un service, ou relancer un workflow alors qu’il n’a pas encore l’accès ou n’a pas dit oui. Lui donner la marche à suivre et attendre.
- Introduire un outil payant, un bandeau pub, ou un compte tiers sans chiffrage préalable ni accord.
- Commits fourre-tout, force-push, ou fichiers énormes dans l’historique.
- Rafraîchir les données via un agent en live au lieu d’un connecteur reproductible.

## 5. Façon de rendre compte

- Français, résultat d’abord, bulles courtes, puces. Définir le jargon. Donner un exemple chiffré quand ça aide.
- Pour un livrable visuel : quelques captures (mobile + bureau, et avant / après s’il y a eu changement), puis ce qui a été vérifié (tests, a11y clair/sombre, Lighthouse, test anti-à-coups), puis ce qui reste.
- Pour une optimisation : tableau avant / après (poids, scores, défauts d’affichage corrigés ou introduits) et une recommandation claire (garder, revert, ou reporter).
- Pour une recherche (sources, pubs, hébergement) : options, coûts, limites, et ce qui attend sa décision. Ne pas enchaîner l’intégration.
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
#  /health  /recap  /dette  /niches  /deputes?groupe=RN&q=  /deputes/PA793214
#  (plus communes, APD, marchés — voir la docstring de api/serve.py)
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
# Publier ce dépôt sur GitHub (privé)

Le catalogue est prêt en local. Le dépôt GitHub `BonelliNathan/depenses-etat` n'a pas pu être créé depuis cette session :

- Les outils Cursor GitHub connectés (`cursor-github`) permettent de lire le compte BonelliNathan, mais n'exposent ni `create_repository` ni `push_files`.
- Cursor Origin pourrait créer un dépôt dans l'espace `nathan-bonelli`, mais ce serait un dépôt Cursor, pas un dépôt GitHub, et la création exige une confirmation explicite. Aucun dépôt Origin n'a donc été créé.
- Le jeton `gh` de la boîte a été essayé. GitHub a refusé la création : `GraphQL: Resource not accessible by personal access token (createRepository)`. Le dépôt n'existe donc pas encore. Il faut relancer la commande ci-dessous depuis un compte ou un jeton qui a le droit de créer un dépôt privé.

Depuis le dossier du projet, avec un compte qui a le droit de créer un dépôt privé :

```bash
cd /workspace/depenses-etat
gh repo create BonelliNathan/depenses-etat --private --source . --remote origin --push
```

Vérifier que le dépôt est bien privé :

```bash
gh repo view BonelliNathan/depenses-etat --json isPrivate,url
```

Ne pas utiliser `--public`. Ne pas pousser vers un dépôt BPI ou Theodo.
11:    "check:visual": "npm run build && node scripts/visual-check.mjs serve ../screenshots/design/latest",
12:    "check:acoups": "npm run build && node scripts/acoups-check.mjs",
13:    "test": "node --test \"src/**/*.test.ts\"",
