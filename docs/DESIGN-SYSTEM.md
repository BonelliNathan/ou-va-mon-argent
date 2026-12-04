# Design system — « Où va mon argent »

> **À lire avant toute modification visuelle de `app/`.** Ce document décrit le système ; le code fait foi pour les
> valeurs : `app/src/styles/tokens.css` est la **seule source de vérité** des couleurs, tailles, espacements, rayons,
> ombres et durées.

## 0. Principes

1. **Lisibilité d'abord.** Un chiffre public se lit sans effort : chiffres tabulaires, unités explicites, longueur de ligne ≤ 68 caractères.
2. **Rien ne déborde.** Aucun défilement horizontal de la page, aucun texte coupé sans raison, aucun graphe hors cadre. Vérifié par `npm run check:visual` (30 vues).
3. **La couleur porte un sens.** Bleu = série principale / action ; corail = mise en évidence (au-dessus d'un seuil, hors APD, ligne de référence) ; bleu pâle = contexte. Pas de couleur décorative dans un graphe.
4. **Sobre mais vivant.** Animations d'apparition, de bascule et de survol, toujours désactivées sous `prefers-reduced-motion`.
5. **Aucun chiffre inventé.** Les valeurs affichées viennent des JSON de `app/public/`.

## 1. Fichiers

| Fichier | Rôle |
|---|---|
| `app/src/styles/tokens.css` | Tokens (variables CSS). **Unique source de vérité.** |
| `app/src/styles/base.css` | Reset léger, polices (@fontsource), typographie de base, focus. |
| `app/src/styles/components.css` | Styles des composants `ui-*`. |
| `app/src/styles/app.css` | Mise en page propre à l'app (en-tête mobile, etc.). |
| `app/src/ui/index.tsx` | Composants React : `Card`, `Metric`/`Metrics`, `CountUp`, `ChartFrame`, `Tabs`, `TableWrap`, `Field`, `Switch`, `Badge`, `Button`, `Callout`, `Reveal`, `Sheet`. |
| `app/src/ui/theme.ts` | `useChartTheme()` : lit les tokens pour Recharts (SVG) + état `prefers-reduced-motion`. |
| `app/src/ui/charts.tsx` | `WrapTick` (libellés d'axe sur 2 lignes), `EndLabel` (étiquette en bout de barre, jamais coupée), `axisProps`. |

Ordre d'import (dans `main.tsx`) : `tokens` → `base` → `components` → `app`.

## 2. Tokens

### Couleurs
| Token | Valeur | Usage |
|---|---|---|
| `--c-paper` / `--c-paper-2` | `#f6f4ee` / `#efece3` | fond de page / bandes, pied de page |
| `--c-surface` / `--c-surface-2` | `#ffffff` / `#fbfaf6` | cartes / encarts |
| `--c-ink` | `#14182b` | texte principal (≈ 16:1) |
| `--c-ink-2` | `#3c4258` | texte secondaire |
| `--c-muted` | `#5d6378` | légendes, métadonnées (≥ 5,5:1, AA) |
| `--c-line` / `--c-line-strong` | `#e2ded2` / `#cbc6b6` | bordures |
| `--c-brand`, `--c-brand-ink`, `--c-brand-soft` | `#2b3fd6`, `#1d2ba3`, `#e8ebfd` | marque, liens, état actif |
| `--c-accent`, `--c-accent-ink`, `--c-accent-soft` | `#e2552d`, `#a8361a`, `#fde9e1` | mise en évidence |
| `--c-ok*`, `--c-warn*`, `--c-danger*`, `--c-info*` | — | badges de fiabilité, alertes |
| `--chart-1` … `--chart-8` | — | séries de graphes, dans cet ordre |
| `--chart-muted` | `#b9bfd3` | séries de contexte |
| `--chart-grid`, `--chart-axis` | — | grille et axes |

### Typographie
- **Titres** : `--font-display` = Fraunces Variable (serif éditorial, italique bleu pour l'accent).
- **Corps et interface** : `--font-body` = Inter Variable. **Code** : `--font-mono`.
- Échelle fluide (360 → 1440 px) : `--fs-xs` 12 · `--fs-sm` 14 · `--fs-base` 16 · `--fs-md` 17→19 · `--fs-lg` 20→24 · `--fs-xl` 24→34 · `--fs-2xl` 32→56 · `--fs-metric`.
- Interlignes : `--lh-tight` 1,12 (titres), `--lh-snug` 1,3, `--lh-body` 1,55.
- Chiffres : `font-variant-numeric: tabular-nums` (classe `.tnum`, métriques, tableaux).

### Espacement, rayons, ombres, mouvement
- Espacement base 4 px : `--sp-1` 4 … `--sp-16` 64. Marge latérale de page : `--gutter` (fluide). Conteneur : `--container` 1180 px.
- Rayons : `--r-sm` 6 · `--r-md` 10 · `--r-lg` 16 (cartes) · `--r-xl` 24 · `--r-pill` 999 (onglets, boutons, badges).
- Ombres teintées encre : `--sh-1` (carte), `--sh-2` (survol), `--sh-3` (flottant : tooltip, panneau), `--sh-focus` (anneau de focus à double cercle).
- Mouvement : `--dur-1` 120 ms (hover) · `--dur-2` 220 ms (onglets) · `--dur-3` 420 ms (apparitions) · `--dur-4` 900 ms (graphes, compteurs). Courbes `--ease-out`, `--ease-in-out`.
- Densité : `:root` = confortable ; `[data-density='compact']` (mode Détaillé) réduit `--density-pad`, `--density-gap`, `--row-pad-y`, `--table-fs`.

## 3. Composants

| Composant | Classe / composant React | Règles |
|---|---|---|
| **Card** | `<Card kicker title desc actions id>` / `.ui-card` | Un bloc = une carte. `kicker` en petites capitales (« ZOOM », « CLASSEMENT · 2025 »). Apparition au scroll (`whileInView`, une fois). |
| **Metric** | `<Metric label value unit decimals hint color>` | Chiffre clé en Fraunces avec compteur animé (`CountUp`), barre colorée à gauche, unité en petit. Grille 4 colonnes → 2 sur mobile. Unité **toujours** affichée. |
| **Chart** | `<ChartFrame height label legend>` | Toujours enveloppé ; hauteur calculée (nb de barres × hauteur de ligne + 40). Couleurs via `useChartTheme()`. Libellés d'axe avec `WrapTick`, valeurs en bout de barre avec `EndLabel`. |
| **Tabs** | `<Tabs items value onChange label role>` | Pastille animée (`layoutId`). `role="tablist"` pour la navigation de sujets, `role="group"` + `aria-pressed` pour Simple/Détaillé. |
| **Table** | `.ui-table` dans `.ui-table-wrap` (`--tall`) | En-tête collant, zébrage, survol bleu doux, colonnes numériques alignées à droite (`.num` ou `data-num-from="N"`). Défilement horizontal **dans** le conteneur, avec ombre de bord. |
| **Filter** | `<Field label>` + `.ui-input` / `.ui-select` | Étiquette au-dessus, hauteur ≥ 44 px, police ≥ 16 px sur mobile (évite le zoom iOS). |
| **Switch** | `<Switch checked onChange title>` | Case à cocher stylée en interrupteur, description sous le titre. |
| **Badge** | `<Badge tone>` | `ok` vérifié, `warn` partiel, `info`, neutre. Pastille + texte. |
| **Button** | `<Button variant>` | `primary` (encre → bleu au survol), `secondary`, `ghost`. ≥ 44 px, effet d'appui `scale(.97)`. |
| **Callout** | `<Callout tone>` | `info` ou `warn`, icône lucide + texte. Pour les avertissements méthodologiques. |
| **RowCards** | `<RowCards items label tall pageSize>` / `.ui-rowcards` | Sous 640 px, remplace un tableau large (Marchés, Prix, **tableau pays du Détaillé Aide**) : une carte par ligne, titre + chiffre clé à droite, champs en 2 colonnes. Le tableau (`.ui-table-wrap.ui-hide-mobile`) reste sur desktop. **Pas de défilement imbriqué** : 20 cartes puis bouton « Afficher plus (N restantes) » (lots de 40). |
| **EmptyState** | `<EmptyState title action>` / `.ui-empty` | Filtre à 0 résultat : icône, titre (« Aucun pays ne correspond »), conseil, bouton « Effacer les filtres ». Masquer le tableau / les cartes vides à côté. `role="status"`. |
| **Plages par année** | `.ui-ranges` | Prix : une ligne par année — année, fourchette en Fraunces, méta (nb de lignes, acheteurs). Préférer à une rangée de pastilles. |
| **Barres clavier** | `FocusableBarShape` (prop `shape` de `<Bar>`) | Chaque barre focusable au Tab, Entrée/Espace = clic, `aria-label` descriptif, anneau bleu `:focus-visible`. Le conteneur du graphe est `role="group"` (pas `img`). |
| **Sheet** | `<Sheet open onClose label>` | Panneau bas d'écran (mobile) : explication d'une barre touchée sans quitter le graphe des yeux. |
| **Sommaire** | `.ui-toc-bar` + `.ui-toc` | Mode Détaillé : collant sous l'en-tête, fondu à droite, section visible surlignée. |

## 4. Règles responsive

Points de contrôle testés : **360, 390, 768, 1280, 1440 px**.

- Conteneur centré `max-width: var(--container)`, marges `--gutter`. Tout enfant de grille a `min-width: 0`.
- ≤ 760 px : en-tête sur 2 lignes (marque + mode / sujets). **Hauteur d'en-tête fixe** : la barre des sujets ne se replie plus au défilement (boucle 6). Le sommaire Détaillé se colle juste dessous (`top: var(--header-h)`, `--header-h` mesuré par `useHeaderHeight`). Ne pas réintroduire de repli au scroll : la détection de remontée s'était révélée peu fiable (liseré à moitié déplié, sommaire décalé).
- ≤ 640 px : métriques en 2 colonnes (indices masqués), filtres empilés, hero compact.
- Tableaux larges : dans `.ui-table-wrap` (`overflow: auto`). Jamais de tableau nu. Tableaux de 7 colonnes ou plus : fournir une vue `RowCards` sous 640 px.
- Colonne chiffrée principale d'un tableau : la placer juste après le nom (ex. « Net 2024 ») pour qu'elle reste visible sur mobile.
- Graphes : `ResponsiveContainer` dans `ChartFrame`, libellés d'axe sur 2 lignes, valeurs en bout de barre, marge droite suffisante (vérifier l'étiquette la plus longue).
- **Ne jamais** mettre `overflow-x: hidden` sur `body` pour masquer un débordement : corriger la cause.
- **Ne jamais** mettre `max-width: 100%` sur `svg` globalement (a écrasé les graphes Recharts à 0 px en boucle 1).

## 5. Animations

| Moment | Animation | Durée |
|---|---|---|
| Chargement du hero | titre mot par mot (fondu + flou), chiffres en compteur | 0,6 s / 1,1 s |
| Changement de sujet / mode | fondu + glissement vertical (`AnimatePresence mode="wait"`), pastille d'onglet en ressort | 0,22 s par phase (≈ 0,45 s au total, sortie puis entrée) |
| Cartes | apparition au scroll (une fois) | 0,5 s |
| Graphes | croissance des barres (Recharts, `isAnimationActive={theme.animate}`) | `--dur-4` |
| Survol / appui | couleur, ombre, `scale(.97)` | `--dur-1` |
| Panneau mobile | montée en ressort depuis le bas | ressort 380/36 |

`prefers-reduced-motion: reduce` → toutes les durées CSS à 0, `useReducedMotion()` désactive les animations JS et Recharts.

## 6. Accessibilité

- **Contraste** : texte principal ≈ 16:1, secondaire ≥ 9:1, muted ≥ 5,5:1 (AA). Les couleurs de graphes ne sont jamais le seul porteur d'information (valeur écrite en bout de barre + légende).
- **Focus** : `:focus-visible` → anneau double `--sh-focus` (blanc + bleu), visible sur fond clair et sombre. Ne jamais le supprimer.
- **Cibles tactiles** ≥ 44 px (boutons, onglets, champs, fermeture du panneau).
- **Structure** : un seul `h1` (hero), `h2` pour les cartes et le pied de page, `h3` pour les sous-parties. Lien d'évitement « Aller au contenu ».
- **Langue** : `lang="fr"`, nombres au format français (`frNum`).
- **Audit** : `node app/scripts/a11y-check.mjs` (axe-core, WCAG 2 A/AA) → 0 violation attendue.

## 7. Vérification (obligatoire avant de dire « fini »)

```bash
cd app
npm run build                 # tsc + vite
npm run check:visual          # construit, lance son propre vite preview (port 4179), 30 vues, sort 1 si débordement
node scripts/a11y-check.mjs [--dark]   # axe-core sur 12 vues, clair ou sombre
node scripts/scroll-shot.mjs <sortie.png> <largeur> <sujet> <mode> <scrollY>        # en-têtes collants (serveur preview intégré)
node scripts/interaction-shots.mjs <dossier>   # survol, zoom, tap mobile, focus
node scripts/keyboard-check.mjs               # barres de graphe au clavier (Tab, Entrée)
node scripts/hero-blur-check.mjs              # flou résiduel du titre du hero après 2 s
```

Toujours **regarder les PNG** : un test d'overflow vert n'empêche pas un graphe vide ou une étiquette coupée.
Avant une capture, vérifier que le bundle servi correspond au build (`curl -s <url> | grep assets/index-`).

## 8. ✅ Checklist — ce que tout agent doit respecter

- [ ] Aucune couleur, taille, espacement, rayon, ombre ou durée en dur : **tokens uniquement** (`var(--…)`). Besoin d'une nouvelle valeur → l'ajouter dans `tokens.css`, pas ailleurs.
- [ ] Utiliser les composants `ui` existants (`Card`, `Metric`, `ChartFrame`, `Tabs`, `TableWrap`, `Field`, `Badge`, `Button`, `Callout`, `Sheet`) plutôt que d'en recréer.
- [ ] Classes préfixées `ui-` pour le système ; pas de style inline sauf pour une valeur calculée (hauteur de graphe, couleur de série venant des tokens).
- [ ] Tout tableau dans `.ui-table-wrap` ; tout graphe dans `ChartFrame` ; étiquettes via `EndLabel`.
- [ ] Unités affichées partout (M USD, Md€, € HT, %). Jamais d'étiquette qui change d'unité en silence.
- [ ] Animations respectant `prefers-reduced-motion`.
- [ ] Graphes utilisables au clavier : barres via `FocusableBarShape`, conteneur en `role="group"`.
- [ ] Focus visible conservé, cibles ≥ 44 px, hiérarchie de titres correcte.
- [ ] Modes **Simple** et **Détaillé** conservés sur les 3 sujets (Aide à l'étranger, Marchés publics, Prix unitaires).
- [ ] `npm run build` + `npm run check:visual` = 30/30 + `a11y-check` = 0 violation, et **captures relues à l'œil**.
- [ ] Aucun chiffre inventé ; pas de modification des connecteurs Python pour une raison visuelle.

## 9. Thème clair / sombre

- Tokens sombres dans `src/styles/tokens.css`, bloc `:root[data-theme='dark']`.
- **Bascule** : bouton rond discret dans l'en-tête (`src/ui/ThemeToggle.tsx`, icônes lune/soleil lucide), à droite de Simple/Détaillé (groupe `.app-controls`). `aria-label` = action (« Passer en thème sombre »).
- **Défaut** : préférence système (`prefers-color-scheme`), suivie en direct. **Choix mémorisé** dans `localStorage` (`ovma-theme`), prioritaire sur le système. Logique : `src/ui/theme-mode.ts`.
- Un petit script dans `index.html` applique le thème **avant le premier rendu** (pas de flash clair).
- Les couleurs Recharts sont relues quand `data-theme` change (`useChartTheme`, MutationObserver).
- Surfaces inversées : `--c-solid` / `--c-on-solid`, `--c-on-solid-2/3`. Onglet sujet actif : `--c-tab-active` / `--c-on-tab-active`. Pastille Simple/Détaillé active : `--c-brand` / `--c-on-brand`. Pastille d'interrupteur : `--c-knob`.
- Règle : **aucune couleur codée en dur** (`#fff`, `rgba(255,255,255,…)`) dans les composants — toujours un token.
- Audit : `node app/scripts/a11y-check.mjs` (clair) et `node app/scripts/a11y-check.mjs --dark` (sombre) → 0 violation attendue dans les deux.

## 10. En-tête sur mobile

- ≤ 760 px : l'en-tête est une **grille 2 colonnes** — ligne 1 : marque à gauche, Simple/Détaillé + bascule thème à droite ; ligne 2 : onglets sujets. Hauteur fixe (≈ 121 px à 360 et 390), pas de repli au défilement.
