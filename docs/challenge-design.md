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
