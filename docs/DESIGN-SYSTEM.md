# Design system — « Où va mon argent »

> **À lire avant toute modification visuelle de `app/`.** Ce document décrit le système ; le code fait foi pour les
> valeurs : `app/src/styles/tokens.css` est la **seule source de vérité** des couleurs, tailles, espacements, rayons,
> ombres et durées.

## 0. Principes

1. **Lisibilité d'abord.** Un chiffre public se lit sans effort : chiffres tabulaires, unités explicites, longueur de ligne ≤ 68 caractères.
2. **Rien ne déborde.** Aucun défilement horizontal de la page, aucun texte coupé sans raison, aucun graphe hors cadre. Vérifié par `npm run check:visual` (30 vues).
3. **La couleur porte un sens.** Bleu d'encre = série principale / action ; rouge tampon = mise en évidence (au-dessus d'un seuil, hors APD, ligne de référence) ; bleu pâle = contexte. Pas de couleur décorative dans un graphe.
4. **Sobre mais vivant.** Une ouverture de page en cascade (du haut vers le bas, < 600 ms), le ticket qui s'imprime, transitions de bascule et de survol ; pas de fondu au scroll, tout en CSS, toujours désactivé sous `prefers-reduced-motion`.
5. **Aucun chiffre inventé.** Les valeurs affichées viennent des JSON de `app/public/`.

## Identité « ticket de caisse » (déc. 2026, anti « AI slop »)

Direction retenue après recherche (voir `docs/anti-ai-slop.md`, maquettes `docs/identite/`). Le nom du projet pose une
question de reçu : *combien, pour quoi, à qui ?* Le ticket de caisse est l'objet quotidien qui y répond.

- **Hero en deux colonnes** : à gauche, ligne de métadonnées (sujet, année, source) en casse normale puis titre en Archivo
  Narrow, **d'une seule voix** (pas de mot en italique ou d'une autre couleur) ; à droite, le **ticket** (`.ui-ticket`) :
  en-tête centré, lignes « libellé …… montant » avec pointillés de conduite, **bord inférieur dentelé** (`::after`).
  Sous 900 px, le ticket passe sous le titre.
- **En-tête** : opaque, **filet double** en bas (registre). Onglets de sujet soulignés en rouge tampon ; sélecteur
  Simple/Détaillé rectangulaire façon tampon ; sommaire du Détaillé en onglets soulignés.
- **Logo** : ticket dentelé avec ligne de total rouge (`Brand.tsx`, `favicon.svg`).
- **Cartes** : filet noir de 3 px en haut, pas d'ombre, pas de bande latérale colorée.
- **Mouvement** : CSS seul, aucune bibliothèque. Ouverture de page en cascade (blocs du haut vers le bas, fondu + 10 px,
  le titre glisse sans jamais être transparent) ; le ticket « s'imprime » de haut en bas (clip-path, 0,6 s).
  Plus d'apparition au scroll. Tout est neutralisé sous `prefers-reduced-motion`.
- **Thème sombre « papier carbone »** : charbon neutre `#161614`, encre claire, mêmes rôles de couleur.

### Règles anti « AI slop » (obligatoires pour tout agent)
Skill de référence côté bot : **`design-anti-ai-slop`**. Recherche et sources : `docs/anti-ai-slop.md`.
- [ ] Pas de dégradé violet/indigo, pas de halo ou blob flou, pas de verre dépoli, pas de texte en dégradé.
- [ ] Ne pas retomber dans la **2ᵉ vague** : crème + serif contrasté + terracotta, mot du titre en italique serif.
- [ ] Pas de pastille (pill) ni de sur-titre en CAPITALES ESPACÉES au-dessus d'un titre ; métadonnées en casse normale, séparées par des virgules (pas de « · »).
- [ ] Pas de rangée de cartes KPI égales dans le hero : utiliser le **ticket** (liste de lignes). Exception admise : les **cartes de données groupées** (fourchettes de prix par année), filet noir en haut, sans ombre. Pas de bande colorée de 3–4 px sur le bord latéral d'une carte.
- [ ] Angles francs ; pas d'onglets ni de navigation en pilule ; pas d'ombre douce sous chaque bloc.
- [ ] Icônes : seulement si elles aident (pas de Lucide décoratif dans les onglets) ; aucun emoji.
- [ ] Mouvement : une animation signature liée au sujet, pas de fondu + glissement sur chaque section.
- [ ] Texte : pas de tiret cadratin dans les titres (deux-points ou virgule) ; pas de mots creux (seamless, unlock…).
- [ ] Ne pas imiter l'État : pas de Marianne, pas de bleu-France `#000091`, pas de rouge Marianne `#e1000f`.
- [ ] Avant de livrer : captures 390 + 1280, clair + sombre, relues à l'œil contre cette liste ; **avant/après** si refonte.

## 1. Fichiers

| Fichier | Rôle |
|---|---|
| `app/src/styles/tokens.css` | Tokens (variables CSS). **Unique source de vérité.** |
| `app/src/styles/base.css` | Reset léger, polices (@fontsource), typographie de base, focus. |
| `app/src/styles/components.css` | Styles des composants `ui-*`. |
| `app/src/styles/app.css` | Mise en page propre à l'app (en-tête mobile, etc.). |
| `app/src/ui/index.tsx` | Composants React : `Card`, `Metric`/`Metrics`, `CountUp`, `ChartFrame`, `Tabs`, `TableWrap`, `Field`, `Switch`, `Badge`, `Button`, `Callout`, `Reveal`, `Sheet`. |
| `app/src/ui/Barres.tsx` | `<Barres>` : graphe en barres horizontales fait maison (HTML + CSS, sans bibliothèque), couleurs = variables CSS (`COULEURS`). |
| `app/src/ui/charts.tsx` | `WrapTick` (libellés d'axe sur 2 lignes), `EndLabel` (étiquette en bout de barre, jamais coupée), `axisProps`. |

Ordre d'import (dans `main.tsx`) : `tokens` → `base` → `components` → `app`.

## 2. Tokens

### Couleurs
| Token | Valeur | Usage |
|---|---|---|
| `--c-paper` / `--c-paper-2` | `#f3f2ee` / `#e9e7e1` | fond de page (papier de ticket, gris neutre) / bandes, pied de page |
| `--c-surface` / `--c-surface-2` | `#fbfaf8` / `#f6f5f1` | ticket, tableaux / encarts |
| `--c-ink` | `#1a1a17` | encre, texte principal (15,6:1) |
| `--c-ink-2` | `#45453f` | texte secondaire |
| `--c-muted` | `#5c5c55` | légendes, métadonnées (6:1, AA) |
| `--c-line` / `--c-line-strong` | `#d6d4cc` / `#b9b7ae` | filets fins / pointillés de conduite |
| `--c-rule` | `#1a1a17` | filets forts (registre, en-tête de ticket, haut de carte) |
| `--c-brand`, `--c-brand-ink`, `--c-brand-soft` | `#1e3f8f`, `#1a3578`, `#e3e7f3` | bleu d'encre (≠ bleu-France `#000091`), liens, état actif |
| `--c-accent`, `--c-accent-ink`, `--c-accent-soft` | `#b8321e`, `#9c2a18`, `#f6e3de` | rouge tampon (≠ rouge Marianne) : mise en évidence, soulignement d'onglet actif |
| `--c-ok*`, `--c-warn*`, `--c-danger*`, `--c-info*` | — | badges de fiabilité, alertes |
| `--chart-1` … `--chart-8` | — | séries de graphes, dans cet ordre |
| `--chart-muted` | `#b9bfd3` | séries de contexte |
| `--chart-grid`, `--chart-axis` | — | grille et axes |

### Typographie
- **Titres et chiffres clés** : `--font-display` = Archivo Narrow (grotesque condensée, 500/600/700).
- **Corps et interface** : `--font-body` = Atkinson Hyperlegible Next (variable, conçue pour la lisibilité).
- **Lignes de ticket et chiffres de tableau** : `--font-mono` = Courier Prime.
- Toutes libres (OFL), via fontsource. **Inter et Fraunces retirés** (marqueurs « AI slop », voir `docs/anti-ai-slop.md`).
- Échelle fluide (360 → 1440 px) : `--fs-xs` 12 · `--fs-sm` 14 · `--fs-base` 16 · `--fs-md` 17→19 · `--fs-lg` 20→24 · `--fs-xl` 24→34 · `--fs-2xl` 32→56 · `--fs-metric`.
- Interlignes : `--lh-tight` 1,12 (titres), `--lh-snug` 1,3, `--lh-body` 1,55.
- Chiffres : `font-variant-numeric: tabular-nums` (classe `.tnum`, métriques, tableaux).

### Espacement, rayons, ombres, mouvement
- Espacement base 4 px : `--sp-1` 4 … `--sp-16` 64. Marge latérale de page : `--gutter` (fluide). Conteneur : `--container` 1180 px.
- Rayons : `--r-sm` 0 · `--r-md` 2 · `--r-lg` 2 · `--r-xl` 4 · `--r-pill` 2. **Angles francs** : pas de pilule, pas de « tout arrondi ».
- Ombres : `--sh-1` = aucune (les filets font le travail), `--sh-2` (survol), `--sh-3` (flottant : tooltip, panneau), `--sh-focus` (anneau de focus à double cercle).
- Mouvement : `--dur-1` 120 ms (hover) · `--dur-2` 220 ms (onglets) · `--dur-3` 420 ms (apparitions) · `--dur-4` 900 ms (graphes, compteurs). Courbes `--ease-out`, `--ease-in-out`.
- Densité : `:root` = confortable ; `[data-density='compact']` (mode Détaillé) réduit `--density-pad`, `--density-gap`, `--row-pad-y`, `--table-fs`.

## 3. Composants

| Composant | Classe / composant React | Règles |
|---|---|---|
| **Card** | `<Card kicker title desc actions id>` / `.ui-card` | Un bloc = une carte. `kicker` en petites capitales (« ZOOM », « CLASSEMENT · 2025 »). Apparition au scroll (`whileInView`, une fois). |
| **Metric** | `<Metric label value unit decimals hint color>` | Ligne de ticket : libellé, pointillés de conduite, montant en Courier Prime avec compteur animé (`CountUp`), unité en petit, précision dessous. `Metrics` = le ticket (titre, sous-titre, bord dentelé). Unité **toujours** affichée. |
| **Chart** | `<ChartFrame height label legend table>` | `table` = `{ caption, colonnes, lignes }` : rend sous le graphe « Voir les données en tableau (N lignes) » (`<details>`, `caption`, `th scope`). **Obligatoire pour tout nouveau graphe.** Toujours enveloppé ; hauteur calculée (nb de barres × hauteur de ligne + 40). Couleurs via `useChartTheme()`. Libellés d'axe avec `WrapTick`, valeurs en bout de barre avec `EndLabel`. |
| **Tabs** | `<Tabs items value hrefOf label>` ou `<Tabs items value onChange label>` | Pastille animée (`layoutId`). Avec `hrefOf` : **vrais liens** `<a href>` et `aria-current="page"` (sujets, Simple/Détaillé). Sans : boutons `aria-pressed` dans un `role="group"` (sélecteur du simulateur). Plus de `role="tab"`. |
| **Table** | `.ui-table` dans `.ui-table-wrap` (`--tall`) | En-tête collant, zébrage, survol bleu doux, colonnes numériques alignées à droite (`.num` ou `data-num-from="N"`). Défilement horizontal **dans** le conteneur, avec ombre de bord. |
| **Filter** | `<Field label hint error>` + `.ui-input` / `.ui-select` | `hint` et `error` sous le champ, reliés par `aria-describedby` ; erreur explicite en `role="alert"` + `aria-invalid` (`<Montant>` du simulateur). Étiquette au-dessus, hauteur ≥ 44 px, police ≥ 16 px sur mobile (évite le zoom iOS). |
| **Switch** | `<Switch checked onChange title>` | Case à cocher stylée en interrupteur, description sous le titre. |
| **Badge** | `<Badge tone>` | `ok` vérifié, `warn` partiel, `info`, neutre. Pastille + texte. |
| **Button** | `<Button variant>` | `primary` (encre → bleu au survol), `secondary`, `ghost`. ≥ 44 px, effet d'appui `scale(.97)`. |
| **Callout** | `<Callout tone>` | `info` ou `warn`, icône lucide + texte. Pour les avertissements méthodologiques. |
| **RowCards** | `<RowCards items label tall pageSize>` / `.ui-rowcards` | Sous 640 px, remplace un tableau large (Marchés, Prix, **tableau pays du Détaillé Aide**) : une carte par ligne, titre + chiffre clé à droite, champs en 2 colonnes. Le tableau (`.ui-table-wrap.ui-hide-mobile`) reste sur desktop. **Pas de défilement imbriqué** : 20 cartes puis bouton « Afficher plus (N restantes) » (lots de 40). |
| **EmptyState** | `<EmptyState title action>` / `.ui-empty` | Filtre à 0 résultat : icône, titre (« Aucun pays ne correspond »), conseil, bouton « Effacer les filtres ». Masquer le tableau / les cartes vides à côté. `role="status"`. |
| **Plages par année** | `.ui-ranges` > `.ui-range` | Prix : **une carte de données par année** : année, fourchette en gros chiffres Archivo Narrow (« de 24,50 à 32,50 € HT »), méta (nb de lignes, acheteurs). Carte : bord 1 px, **filet noir de 3 px en haut**, angles droits, sans ombre (même règle que `Card`). Cartes de données groupées autorisées (déc. 2026, demande de Nathan : lisibles et organisées). |
| **Barres clavier** | `FocusableBarShape` (prop `shape` de `<Bar>`) | Chaque barre focusable au Tab, Entrée/Espace = clic, `aria-label` descriptif, anneau bleu `:focus-visible`. Le conteneur du graphe est `role="group"` (pas `img`). |
| **Sheet** | `<Sheet open onClose label>` | Panneau bas d'écran (mobile) : explication d'une barre touchée sans quitter le graphe des yeux. |
| **Sommaire** | `.ui-toc-bar` + `.ui-toc` | Mode Détaillé : collant sous l'en-tête, fondu à droite, section visible surlignée. |
| **Montant principal** | `<MetricPrimary label value unit decimals hint>` / `.ui-metric--primary` | Première ligne du ticket : libellé au-dessus, **gros montant** en Archivo Narrow (animé par NumberFlow), unité en petit, précision dessous, filet double en dessous. Les lignes suivantes deviennent des « dont ». Un seul par ticket. |
| **Annotation** | `<Annote>` | Soulignement « à la main » en rouge tampon sur le chiffre clé de la phrase « en clair ». **Une seule par page.** Trait SVG en image de fond du texte (`.ui-annote`, `box-decoration-break: clone`) : présent dès le HTML pré-rendu, suit le retour à la ligne et le zoom ; tracé de gauche à droite (0,52 s), statique sous `prefers-reduced-motion` ; couleur claire / sombre par variable. |
| **Sources du hero** | `.ui-hero__src` | Ligne discrète sous la phrase « en clair » : « Sources : …, Fiabilité : … », puis « Copier le lien de cette vue » (bouton lien, confirmation en `aria-live`). |
| **Libellé de champ** | `<Field label>` / `.ui-field__label` | En casse normale, 14 px, gris foncé : une question se lit mieux qu'en petites capitales. Espace insécable ajoutée avant « ? ! : ; ». |
| **Encart « sur 100 € »** | `.ui-part` | Trois lignes à barre (qui dépense), la ligne de l'État en rouge tampon, puis une liste simple (à quoi). Arrondis au plus fort reste pour que la somme fasse 100 €. Sur mobile, la barre passe sous le libellé. |
| **Tableau en fiches (mobile)** | `.ui-prose--donnees` | Sous 600 px, chaque ligne du tableau Données devient une fiche avec ses intitulés (Fichier, Contenu, Source, Licence). |
| **Terme expliqué** | `<Terme t="APD">` / `.ui-terme` | Sigle ou mot technique souligné en pointillé ; définition courte (glossaire `app/src/lib/termes.ts`, mots de la page Facile à lire) au survol, au focus clavier et au toucher, Échap referme, lue par `aria-describedby`. Sur mobile, la bulle s'affiche en bas de l'écran. Préférer d'abord le mot simple ; `Terme` sert quand le sigle doit rester. |
| **Formulaire du simulateur** | `<SimForm>` / `.ui-sim` | Dans le hero « Mon argent », sous le titre : sélecteur « Je connais mon impôt / J’indique mon salaire », champs `.ui-input` / `.ui-select` (impôt en gros, `.ui-input--big`), cases `.ui-check`, note de confidentialité (« Calcul fait dans ton navigateur : rien n’est envoyé »). Mobile d'abord : une colonne, champs ≥ 44 px. Sous 900 px, bouton `.ui-sim__voir` « Voir où vont mes N € » : défile jusqu'au ticket (`#ton-ticket`, région focusable `tabIndex=-1`) et y place le focus ; défilement instantané si mouvement réduit ; masqué en deux colonnes. |
| **Calculer ma part (hero)** | `MaPart` dans `Hero.tsx` / `.ui-hero__part` | Hero des sujets en Simple, sous les sources : « Combien paies-tu d’impôt sur le revenu ? » + bouton « Calculer ma part ». Même saisie et même mémorisation que le simulateur (`useMonArgent`), remplit la ligne « Ta part » du ticket, résultat en `role="status"`, lien « Simulateur complet → ». Pas de décor de remplissage. |
| **Pages texte** | `<ContentPage>` / `.ui-prose` (`--facile`) | Méthode, Questions fréquentes, Données, Accessibilité, Facile à lire : Markdown de `app/content/*.md`, colonne de 72 caractères, tableaux `.ui-table`. |
| **Barres par mission** | `.ui-parts` | Liste ordonnée des missions : nom, barre horizontale (la première en rouge tampon, les autres en bleu), montant, part en %. Sous 640 px, nom et montant sur la première ligne, barre et % sur la seconde. |

**Vue dans l'adresse** : de vrais chemins (`/aide/`, `/aide/detaille/`, `/marches/`, `/prix/`, `/mon-argent/`, `/methode/`…), définis dans `app/src/routes.ts` (titre, description, canonique, JSON-LD). Les anciens liens `#aide/detaille` sont redirigés. L'accueil `/` est « Aide à l'étranger » en Simple. Tout lien interne est un `<a href>` (le routeur intercepte le clic) ; chaque page est pré-rendue en HTML au build.
Le simulateur « Mon argent » n'est **pas** un onglet et pas la page d'accueil (demande de Nathan, déc. 2026) : un bouton
plein « Où va mon argent ? » (`.app-sim-link`, même style que le bouton principal, souligné en rouge tampon quand on y
est) est placé juste après les onglets de sujet, dans l'en-tête ; sur mobile, il passe à droite de la ligne des sujets.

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
| Ouverture de page | cascade du haut vers le bas : fondu + glissement de 10 px, délais 0 à 340 ms ; le titre (LCP) glisse sans fondu ; souligné tracé à 380 ms | 0,26 s par bloc, tout fini avant ~600 ms |
| Ticket du hero | s'imprime de haut en bas (clip-path) | 0,6 s |
| Changement de sujet / mode | fondu + glissement court de la nouvelle vue (`.ui-swap`) | 0,22 s |
| Graphes | croissance des barres (`.ui-barres__trait`, CSS) | 0,52 s |
| Survol / appui | couleur, ombre, `scale(.97)` | `--dur-1` |
| Panneau mobile | montée depuis le bas (`.ui-sheet`, rendu dans `<body>`) | 0,26 s |

Règles : CSS seul (`components.css`, « Ouverture de page ») ; `animation-fill-mode: backwards` (aucun `transform` résiduel, qui
piégerait les éléments `position: fixed`) ; le HTML pré-rendu s'anime sans JavaScript et finit visible ; au démarrage de React,
`--deja` (main.tsx) fait reprendre les animations des éléments recréés au même point au lieu de les rejouer.

`prefers-reduced-motion: reduce` → toutes les durées CSS à 0, animations d'ouverture coupées ; barres sans croissance.

## 6. Accessibilité

- **Contraste** : texte principal ≈ 16:1, secondaire ≥ 9:1, muted ≥ 5,5:1 (AA). Les couleurs de graphes ne sont jamais le seul porteur d'information (valeur écrite en bout de barre + légende).
- **Focus** : `:focus-visible` → anneau double `--sh-focus` (blanc + bleu), visible sur fond clair et sombre. Ne jamais le supprimer.
- **Cibles tactiles** ≥ 44 px (boutons, onglets, champs, fermeture du panneau).
- **Structure** : un seul `h1` (hero), `h2` pour les cartes et le pied de page, `h3` pour les sous-parties. Lien d'évitement « Aller au contenu ».
- **Langue** : `lang="fr"`, nombres au format français (`frNum`).
- **Focus non masqué** : `scroll-padding-top` = hauteur de l'en-tête collant ; après une navigation, le focus va sur `<main>`.
- **Données** : chaque graphe a son tableau ; le simulateur annonce son résultat (`aria-live`, 600 ms d'attente).
- **État RGAA critère par critère** : `docs/seo-a11y.md`.
- **Audit** : `node app/scripts/a11y-check.mjs` (axe-core, WCAG 2 A/AA) → 0 violation attendue.

## 7. Vérification (obligatoire avant de dire « fini »)

```bash
cd app
npm run build                 # tsc + vite + pré-rendu (échoue si une page n'a pas 1 h1, un titre, ≥ 80 mots)
npm run check:visual          # construit, lance son propre vite preview (port 4179), 40 vues, sort 1 si débordement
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
- Les couleurs des graphes sont des variables CSS : le thème clair / sombre s'applique sans JavaScript.
- Surfaces inversées : `--c-solid` / `--c-on-solid`, `--c-on-solid-2/3`. Onglet sujet actif : `--c-tab-active` / `--c-on-tab-active`. Pastille Simple/Détaillé active : `--c-brand` / `--c-on-brand`. Pastille d'interrupteur : `--c-knob`.
- Règle : **aucune couleur codée en dur** (`#fff`, `rgba(255,255,255,…)`) dans les composants — toujours un token.
- Audit : `node app/scripts/a11y-check.mjs` (clair) et `node app/scripts/a11y-check.mjs --dark` (sombre) → 0 violation attendue dans les deux.

## 10. En-tête sur mobile

- ≤ 760 px : l'en-tête est une **grille 2 colonnes** — ligne 1 : marque à gauche, Simple/Détaillé + bascule thème à droite ; ligne 2 : onglets sujets. Hauteur fixe (≈ 121 px à 360 et 390), pas de repli au défilement.

**Sous 360 px** (320 px, zoom 400 %) : le bouton « Où va mon argent ? » passe sur une 3ᵉ ligne pleine largeur, sous les
trois sujets, pour qu'aucun sujet ne soit masqué.

## Graphe en barres (`<Barres>`)

Remplace Recharts (−118 Kio compressés sur Aide, Marchés, Prix). Grille CSS : colonne des libellés (vrai texte,
retour à la ligne, « … » au-delà de 2 ou 3 lignes, texte complet en `title`) et piste des barres.
- Chaque ligne est un bouton qui couvre toute la largeur (cible large) : Tab, Entrée ; nom accessible = libellé + valeur.
- Info-bulle au survol et au focus clavier (`role="tooltip"`, `aria-describedby`), Échap la ferme ; au doigt : panneau du bas.
- Valeurs négatives depuis une ligne zéro ; graduations rondes (`graduations()`) ; ligne de référence en tirets rouges.
- L'équivalent textuel reste le tableau « Voir les données en tableau » de `ChartFrame`.
