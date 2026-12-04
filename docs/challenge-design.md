# Challenge design — « Où va mon argent »

Journal des boucles de refonte visuelle (construire → challenger à voix haute → corriger).
Captures : `screenshots/design/<boucle>/<largeur>-<sujet>-<mode>.png`.
Test d'overflow : `cd app && npm run check:visual` (voir `app/scripts/visual-check.mjs`).

## Boucle 0 — état initial (6h25, Bogotá)

**Structure.** `app/src` : `App.tsx` (sélecteur de sujet `<select>` + bascule Simple/Détaillé), 3 sujets
(Aides à l'étranger, Marchés — offre unique, Prix unitaires mobilier), 5 composants de vue, 1 seul fichier CSS
(`App.css`, 58 lignes) + `index.css` résiduel du gabarit Vite. Aucune typo chargée (system-ui), aucune animation
(`isAnimationActive={false}` partout), couleurs en dur dans 3 fichiers (`#2f5d8a`, `#c8693c`…).

**Test d'overflow (captures `screenshots/design/avant/`)** : 26/30 vues OK. KO : Prix unitaires à 360 et 390 px
(tableau de 428 à 522 px de large, non enveloppé dans un conteneur défilant). `body { overflow-x: hidden }`
masquait le problème au lieu de le corriger.

**Critiques (designer senior, à voix haute).**
- Identité : le titre dit encore « Où va l'argent public — aides à l'étranger » alors qu'il y a 3 sujets ; pas de
  marque, pas de hero, footer qui parle d'« agent » et de « push » (bruit interne).
- Navigation : le sujet est un `<select>` natif minuscule non stylé, collé à la bascule ; c'est la décision la plus
  importante de la page et elle est la moins visible.
- Hiérarchie : tout est en 14–16 px gris/noir ; aucun chiffre clé mis en avant alors que le produit EST des chiffres.
- Graphes : 8 couleurs arbitraires sans sens (les couleurs ne codent rien), libellés d'axe coupés
  (« RESEAU DES ACHETEU »), grille pointillée lourde, tooltip noir brut.
- Formulaires : case à cocher + phrase de 4 lignes, `<select>` non stylés, aucun état focus visible.
- Prix unitaires : boutons natifs gris, plage de prix en ligne avec « · » final, tableau qui déborde.
- Détaillé : 10 panneaux identiques à la suite, aucun sommaire, tableaux denses sans zébrage ni alignement cohérent.
- Aucune animation, aucun respect explicite de `prefers-reduced-motion` (rien à respecter…).

## Boucle 1 — construire le système (6h27 → 6h35)

**Fait.** Tokens CSS (`app/src/styles/tokens.css`, source unique), base typographique (Fraunces display +
Inter corps, via @fontsource), composants `ui-*` (`components.css` + `src/ui/index.tsx`), thème Recharts lu
depuis les tokens (`src/ui/theme.ts`), libellés d'axe sur 2 lignes (`src/ui/charts.tsx`). Nouvelle coquille :
en-tête collant translucide, onglets de sujets à pastille animée (motion `layoutId`), hero par sujet avec 4
chiffres clés en compteur animé, pied de page « Où va mon argent ». Graphes animés, couleurs sémantiques
(corail = au-dessus de 50 % / hors APD ; bleu = principal ; bleu pâle = contexte), étiquettes de valeur en bout de barre.
Libs ajoutées : `motion`, `lucide-react`, `@fontsource-variable/inter`, `@fontsource-variable/fraunces`,
`playwright-core` (dev, captures).

**Bug trouvé par les captures** : graphes vides ! `max-width: 100%` sur `svg` (reset) + conteneur Recharts de
0 px ⇒ SVG écrasé à 0. Le test d'overflow passait quand même : un test vert ne prouve pas que c'est beau →
toujours regarder les PNG. Corrigé (reset limité à `img`).

**Test d'overflow** : 30/30 (contre 26/30 en boucle 0).

**Challenge (designer senior, à voix haute).**
1. La bascule Simple/Détaillé est perdue sous le hero, loin du contenu ; quand on a défilé, il faut remonter.
   → la mettre dans l'en-tête collant.
2. En Détaillé, le hero (titre + 4 chiffres) repousse les tableaux d'un écran entier. → hero compact en Détaillé.
3. Le titre de la carte (« Où va l'aide française ? (vue simple 2024) ») répète le h1. → titre descriptif.
4. Noms d'acheteurs en MAJUSCULES (« COMMUNE DE MARSEILLE ») : ça crie et c'est moins lisible. → casse de titre à l'affichage (donnée inchangée).
5. Colonne CPV qui s'empile verticalement (« 45, / 44, / 72 ») ; colonnes trop étroites. → `nowrap` + largeurs mini.
6. Sommaire du Détaillé : la dernière pastille est coupée sans indice de défilement, et il disparaît au scroll.
   → fondu en bord + sommaire collant sous l'en-tête.
7. Le h1 apparaît d'un bloc : pour « impressionnant », une entrée mot par mot, sobre.
8. Bundle JS 863 kB en un morceau (alerte Vite). → découper (vendor recharts / motion).
9. Pas de vérification du focus clavier ni du contraste en capture. → à faire en boucle 3.

## Boucle 2 — hiérarchie et navigation (6h35 → 6h39)

**Fait.** Bascule Simple/Détaillé déplacée dans l'en-tête collant ; sur mobile la barre des sujets se replie quand on
descend. Hero compact en Détaillé (titre réduit, chiffres en bandeau). Titre révélé mot par mot. Sommaire du Détaillé
collant, à fondu de bord, qui surligne la section visible. Noms d'acheteurs en casse de titre (affichage seulement),
CPV sur une ligne. Bundle découpé (react / recharts / motion).

**Piège méthodologique.** Un serveur `vite preview` lancé avant un rebuild sert l'ancien build : des captures
« identiques » ne prouvent rien. → `check:visual` construit désormais et lance son propre serveur (port 4179) ;
toujours comparer le hash du bundle servi.

**Captures** : `screenshots/design/boucle2/` (30/30 sans débordement).

## Boucle 3 — interactions et accessibilité (6h39 → 6h49)

**Fait.**
- Zoom Ukraine : les étiquettes hors APD affichaient « 6 500 » (Md€ ×1000) ; elles affichent maintenant la vraie
  valeur avec son unité (« 6,5 Md€ »). Le survol et le panneau aussi.
- Bug trouvé en capture : « 7,9 Md€ » coupé en deux lignes (« 7,9 » / « Md€ ») par le LabelList de Recharts →
  `EndLabel` (un seul `<text>`), appliqué aux 3 graphes, marge droite adaptée.
- Mobile : l'explication d'une barre touchée apparaissait sous le graphe, hors écran → panneau bas d'écran (`Sheet`).
- Pied de page : `h4` après `h1` → `h2` ; audit axe-core (`app/scripts/a11y-check.mjs`) : **0 violation** sur 12 vues.
- Focus clavier : anneau double blanc + bleu visible (capture `boucle3/focus-clavier.png`).
- Design system documenté : `docs/DESIGN-SYSTEM.md`, lié depuis `README.md` et `app/README.md`.

**Captures** : `screenshots/design/boucle3/` (dont `zoom-ukraine-1280.png`, `zoom-ukraine-390.png`,
`mobile-tap-panneau.png`) ; sélection pour Nathan : `screenshots/design/pour-nathan/b3-*.png`.
Overflow 30/30.

**Challenge (designer senior, à voix haute) — pour la boucle 4 :**
1. Sur mobile Simple, le hero + 4 métriques occupent tout le premier écran : le graphe n'est pas visible sans défiler.
2. Mode Détaillé : les chiffres clés du hero sont répétés et poussent les tableaux.
3. Prix unitaires : graphe **et** tableau disent la même chose ; sur mobile, double longueur.
4. Couleurs du hero : 4 métriques = 4 couleurs différentes sans sens.
5. Les barres Recharts ne sont pas atteignables au clavier (pas de focus sur une barre).
6. Pas de thème sombre (optionnel).

## Boucle 4 — densité mobile et lecture des tableaux (6h49 → 6h55)

**Fait.**
- Chiffres clés du hero réservés au mode Simple (en Détaillé ils répétaient le contenu et repoussaient les tableaux).
- Barre colorée des métriques : une seule couleur (bleu). Les 4 couleurs différentes ne codaient rien.
- Hero et métriques plus compacts sur mobile : le graphe apparaît dans le premier écran.
- Prix, mode Simple : le tableau (doublon du graphe) est replié dans « Voir les N lignes en tableau » ; ouvert en Détaillé.
- Libellés d'axe mobile : axes élargis, ellipse seulement si le texte déborde vraiment, 3 lignes autorisées pour Prix.
- **Bug trouvé en capture (mobile, Détaillé)** : le tableau pays montrait « Net 2024 » coupé (« 4 » pour 443,96).
  → colonne « Net 2024 » déplacée juste après le nom du pays, en gras. Vérifié à 360 et 390 px.

**Captures** : `screenshots/design/boucle4/` (30/30 sans débordement) ; sélection : `screenshots/design/pour-nathan/b4-*.png`.

**Challenge restant (designer senior) :**
1. Tableaux Marchés (9 colonnes) et Prix (7 colonnes) en Détaillé mobile : défilement horizontal inévitable ; proposer une vue « cartes » par ligne sous 640 px.
2. Titre du hero : le mot en italique bleu paraît flou sur certaines captures mobiles après changement de sujet (animation de flou mot par mot) — à confirmer en capture après 2 s.
3. Barres Recharts non atteignables au clavier.
4. Thème sombre : non fait (optionnel).

## Boucle 5 — mobile Détaillé et clavier (6h56 → 7h07)

**1. Flou du titre du hero mobile** : vérifié 2 s après chargement et après chaque changement de sujet
(`app/scripts/hero-blur-check.mjs`). Tous les mots sont à `blur(0px)`, opacité 1. Captures nettes
(`boucle5/hero-*-390-2s.png`). **Aucun flou résiduel** : l'impression de flou venait de captures prises pendant l'animation.

**2. Tableaux larges en Détaillé mobile** : sous 640 px, Marchés (9 colonnes) et Prix (7 colonnes) passent en
**cartes par ligne** (`src/ui/RowCards.tsx`) : nom en tête, chiffre clé en grand à droite (taux d'offre unique, € HT),
autres champs en grille de 2 colonnes. Le tableau reste tel quel sur desktop.

**3. Barres de graphe au clavier** : `FocusableBarShape` (`src/ui/charts.tsx`) — chaque barre est focusable (Tab),
Entrée/Espace fait comme le clic (zoom dans Aide ; panneau de détail sous le graphe dans Marchés et Prix), avec
`aria-label` descriptif (« Ukraine (APD nette) : 101,4 M USD. Entrée pour zoomer »). Anneau de focus bleu visible.
Vérifié par `app/scripts/keyboard-check.mjs` sur les 3 sujets.
Pièges rencontrés : un `scrollIntoView` programmatique fait perdre le focus (défaut du script de test, pas de l'app) ;
le cadre du graphe avait `overflow: hidden`, qui coupait l'anneau des petites barres → `overflow: visible`.

**Accessibilité** : les barres focusables dans un conteneur `role="img"` créaient 7 violations « nested-interactive » ;
le conteneur est passé en `role="group"`. Liste de cartes défilante rendue focusable. **Résultat : 0 violation** sur 12 vues.
**Overflow** : 30/30.

**Captures** : `screenshots/design/boucle5/` ; sélection : `screenshots/design/pour-nathan/b5-*.png`.

**Reste** : tableau pays / séries du Détaillé Aide sur mobile (défilement horizontal dans le conteneur, colonne clé déjà
avancée) ; thème sombre (optionnel) ; navigation par flèches entre barres (aujourd'hui Tab barre par barre).

## Boucle 6 — polish « designer senior » (7h08 → 7h45)

**Challenge à voix haute : qu'est-ce qui gêne encore un designer exigeant ?**

1. **Sticky mobile** : en-tête collant + sommaire Détaillé. En descendant, la barre des sujets se repliait et laissait
   un trou ; en remontant, elle restait à moitié dépliée (liseré sombre) et le sommaire se décalait.
   La détection « on remonte » comparait deux événements de scroll successifs (seuil 2 px) : les petits pas de molette
   ou de doigt n'étaient pas vus. Distance cumulée essayée : échec aussi.
2. **Cartes par ligne Marchés** : défilement imbriqué (liste de 70 vh dans la page) — deux barres de défilement sur mobile.
   Et surtout un **« ); » affiché** sous les cartes : une fermeture JSX en trop, devenue du texte littéral.
   Ni `vite build` ni `tsc` ne le signalaient.
3. **Filtres à 0 résultat** : tableau vide avec seulement ses en-têtes, aucun message.
4. **Prix** : fourchettes par année en rangée de pastilles, difficiles à comparer.
5. **Mots coupés en plein milieu** sur mobile 360 (« multilatér / ales », « contribut / ions ») : `overflow-wrap: anywhere`
   sur `body`.
6. **Tableau des agrégats à 360 px** : 33 px de défilement horizontal, dernière colonne et ses décimales coupées.
   Les codes « F », « S », « E »… ne sont **pas** coupés : ce sont les codes de région OCDE complets (ALLR, DPGC, ALLMR, F, F6, F4, S, E, A, O).
7. **Thème sombre** : non préparé ; plusieurs `#fff` codés en dur.

**Corrections**

1. **Repli de la nav au défilement désactivé** (solution de repli sûre) : en-tête à hauteur fixe (390 px : 121 px ;
   360 px : 155 px, 3 lignes ; 1280 px : 67 px), sommaire collé dessous. Mesuré et capturé en descente **et** en remontée
   à 360, 390 et 1280 : sommaire = bas de l'en-tête, aucun trou, aucun chevauchement.
2. **Cartes** : suppression du défilement imbriqué → 20 cartes puis « Afficher plus (N restantes) ». « ); » supprimé.
3. **`EmptyState`** (icône, titre, conseil, « Effacer les filtres ») pour le tableau pays (Aide Détaillé) et Marchés Détaillé.
4. **Prix** : liste `.ui-ranges` (année · fourchette en Fraunces · méta).
5. **`overflow-wrap: break-word`** : les mots ordinaires ne sont plus coupés ; les mots longs (URL, SIRET) ne débordent pas.
6. **Agrégats** : `data-cols="3"` — en-têtes sur 2 lignes, marges réduites. 390 px : tient (326/326). 360 px : reste
   9 px de défilement dans le conteneur, mais toutes les valeurs et décimales sont visibles.
7. **Thème sombre préparé** : `:root[data-theme='dark']` ; tokens `--c-solid`, `--c-on-solid`, `--c-on-solid-2/3`,
   `--c-tab-active`. En sombre, l'onglet sujet actif était illisible (pastille sombre) → pastille crème. **Pas de bascule UI.**

**Vérifications** : `check:visual` 30/30 sans débordement ; a11y (axe, 12 vues) 0 violation ; tests Python 3/3.

**Captures** : `screenshots/design/boucle6/` ; sélection `screenshots/design/pour-nathan/b6-*.png`.

**Reste volontairement non fait** : bascule de thème sombre (et audit contraste sombre complet) ; transitions
sujet/mode inchangées (0,35 s) ; 9 px de défilement horizontal du tableau des agrégats à 360 px ; tableau pays Détaillé
Aide (6 colonnes) toujours à défilement horizontal sur mobile ; navigation par flèches entre barres.

## Boucle 7 — cohérence mobile et thème sombre (7h23 → 7h45)

**Challenge à voix haute**

1. Tableau pays du Détaillé Aide (6 colonnes) : sur mobile, défilement horizontal dans le conteneur, alors que
   Marchés et Prix passent en cartes par ligne → incohérence du design system.
2. Agrégats à 360 px : 9 px de défilement horizontal restants.
3. Thème sombre : tokens prêts mais aucune bascule ; `#fff` codé en dur sur la pastille de l'interrupteur.
4. Transitions sujet/mode : 0,35 s par phase, soit ≈ 0,7 s de sortie + entrée.

**Corrections**

1. **Tableau pays → `RowCards`** sous 640 px : nom + code · région, « Net 2024 » en grand à droite, Dons / Multi. imputé /
   Humanitaire en grille, « Afficher plus » par lots. Le tableau reste sur desktop. Plus de défilement horizontal
   visible à 360 et 390.
2. **Agrégats 360 px** : cause trouvée — la règle `.ui-table[data-num-from='2'] … nth-child(n+2)` imposait
   `white-space: nowrap` aux en-têtes numériques avec une spécificité supérieure. Corrigé : **296/296**, aucun défilement.
3. **Bascule clair / sombre** dans l'en-tête (lune/soleil, discret) : préférence système par défaut (suivie en direct),
   choix mémorisé (`localStorage` `ovma-theme`), appliqué avant le premier rendu (script dans `index.html`).
   Les couleurs des graphes sont relues au changement de thème. Pastille de l'interrupteur → token `--c-knob`.
   **Contraste sombre** : axe signalait 12 violations (texte blanc sur la pastille bleue claire « Simple/Détaillé », 2,97:1)
   → token `--c-on-brand` (encre foncée en sombre). **Après correction : 0 violation en sombre, 0 en clair.**
   Effet de bord corrigé : le bouton ajoutait une 3ᵉ ligne à l'en-tête mobile (et à 360 la marque était recouverte) →
   en-tête mobile en grille 2 colonnes, 2 lignes, 121 px.
4. **Transitions** : 0,22 s par phase (≈ 0,45 s au total), glissement réduit (10 px / −6 px). Essai en `popLayout`/`sync` :
   la vue suivante démarrait avec un retard → conservé `mode="wait"`. `prefers-reduced-motion` : aucune animation (vérifié).

**Vérifications** : `check:visual` 30/30 ; a11y clair 0 violation ; a11y sombre 0 violation ; tests Python 3/3.

**Captures** : `screenshots/design/boucle7/` ; sélection `screenshots/design/pour-nathan/b7-*.png`.

**Reste** : à 768 px, l'en-tête est sur 3 lignes (déjà le cas avant la boucle 7) ; audit contraste sombre manuel des
graphes (axe ne teste pas le SVG) ; séries du Détaillé Aide sur mobile.

## Anti « AI slop » : refonte identité « ticket de caisse » (4 déc. 2026)

**Recherche** : 24 sources (voir `docs/anti-ai-slop.md`). Constat : le site évitait la 1ʳᵉ vague (violet, Inter seul) mais
cochait nettement la **2ᵉ vague** (crème `#f6f4ee` + Fraunces + corail + mot en italique bleu + pastille) et le kit
« 4 cartes KPI à bande latérale ».

**Challenge à voix haute (boucle 1)** : la première version du ticket avait un bord dentelé quasi invisible (masque CSS) et
le titre gardait sa 2ᵉ moitié en bleu → encore le marqueur « accent coloré ». Corrigé : pseudo-élément avec contour
(technique testée dans `/workspace/slop-tooth`), titre entièrement en encre.

**Boucle 2** : sur mobile, deux filets se suivaient sous l'en-tête (filet double de l'en-tête + filet haut de la ligne de
métadonnées) et la ligne de métadonnées passait sur deux lignes avec une virgule mal placée. Corrigé : un seul filet
(celui de l'en-tête), métadonnées en une phrase.

**Boucle 3** : le point d'interrogation de « Combien coûte une chaise d'école ? » se retrouvait seul sur une ligne à
1280 px → espace insécable avant « ? ». Fourchettes Prix encore en petites boîtes → lignes pointillées de ticket.
Sommaire du Détaillé en pilules → onglets soulignés. Tirets cadratins et points médians des titres → deux-points/virgules.

**Vérifications** : `check:visual` 30/30 ; a11y clair 0 ; a11y sombre 0 ; tests Python 17/17 ; clavier OK ; reduced-motion :
aucune animation en cours (vérifié par `document.getAnimations()`).

**Captures** : `screenshots/design/pour-nathan/slop-avant-*.png` (état 35aa6dc) et `slop-apres-*.png` (12 vues chacun).

**Reste** : badges de fiabilité encore arrondis-pastille (léger) ; avertissement jaune « Échantillon minuscule » garde son
fond teinté ; audit manuel du contraste des graphes en sombre.
