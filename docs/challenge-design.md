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
