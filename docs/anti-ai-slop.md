# Anti « AI slop » : marqueurs, audit et identité — « Où va mon argent »

> Recherche faite le 4 déc. 2026 (heure de Bogotá). « AI slop » = un rendu visiblement généré par IA : générique,
> interchangeable, sans décision de design propre au sujet. **Un marqueur isolé ne prouve rien** ; c'est leur
> accumulation, sans rien que seul ce projet pourrait montrer, qui fait « slop » (consensus de presque toutes les sources).

## 1. Sources consultées (23)

| # | Source | URL | Type |
|---|---|---|---|
| S1 | Anthropic — skill `frontend-design` | https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md | skill officiel (liste des « clusters » IA, dont la 2ᵉ vague) |
| S2 | Anthropic — Claude Cookbook, *Prompting for frontend aesthetics* | https://platform.claude.com/cookbook/coding-prompting-for-frontend-aesthetics | guide officiel |
| S3 | Anthropic — *Improving frontend design through Skills* | https://claude.com/resources/articles/improving-frontend-design-through-skills | article officiel |
| S4 | Slop Patterns (Precious Studio) — 562 motifs | https://sloppatterns.com/ | catalogue |
| S5 | AI Slop Websites — *39 tells, scored* | https://aislopwebsites.com/tells/ | catalogue noté |
| S6 | AI Slop Websites — *Second-generation tasteful defaults* | https://aislopwebsites.com/tells/second-gen-defaults/ | fiche |
| S7 | AHD — *The slop taxonomy* (39 tells) | https://ahd.adastra.computer/taxonomy | taxonomie |
| S8 | Strict — *AI slop in UI: the tells* | https://strictthemes.com/guides/ai-slop-ui-tells/ | guide |
| S9 | Kitsuvo — *How to Tell If a Website Is Made by AI* | https://kitsuvo.com/blog/how-to-tell-if-a-website-was-made-with-ai | guide |
| S10 | Bad HTML — *AI-Slop Website Design: 30 signs* | https://badhtml.com/ai-slop-website-design/ | liste |
| S11 | Sam Vllaco — *Does My Website Look AI-Generated? 10 Signs* | https://samvllaco.com/writing/does-my-website-look-ai-generated/ | liste |
| S12 | Sitepeel — *How to Tell If a Website Looks AI-Generated* | https://sitepeel.dev/guides/check-if-website-looks-ai-generated/ | guide |
| S13 | Sitepeel — *Is This Website Vibe Coded?* | https://sitepeel.dev/guides/vibe-coded-website/ | guide |
| S14 | Sailop — *35 Fixes* (Lovable, v0, Bolt) | https://sailop.com/blog/de-ai-your-lovable-v0-bolt-site | guide |
| S15 | qodesign — *Make UI Not Look AI-Generated: A v0 Checklist* | https://qodesign.dev/blog/make-v0-app-not-look-ai-generated | checklist |
| S16 | CodeMySpec — *Why Vibe Coded Websites All Look the Same* | https://codemyspec.com/blog/vibe-coded-websites-look-the-same | article |
| S17 | Designpixil — *Vibe-Coded Apps Look the Same: Data From 832 Websites* | https://designpixil.com/blog/vibe-coded-apps-design-study | **étude chiffrée** |
| S18 | Reddit r/UX_Design — *How AI is killing Inter* | https://www.reddit.com/r/UX_Design/comments/1lw9igb/how_ai_is_killing_inter/ | discussion |
| S19 | MakeFont — *Why AI-built websites all look the same* | https://makefont.ai/guides/why-ai-websites-look-the-same | article |
| S20 | Dashboard Templates — *The Tells of an AI-Generated Dashboard* | https://getdashboardtemplates.com/blog/ai-generated-dashboard-tells | guide data |
| S21 | Savva Sicevs — *Good Dashboard Design vs AI Slop* | https://ssicevs.com/blog/good-dashboard-design-vs-ai-slop | guide data |
| S22 | Undefault — *Lucide in every slot* | https://undefaultstudio.com/tells/lucide-everywhere | fiche icônes |
| S23 | Refero — *Anti-AI-Slop Guide* | https://github.com/referodesign/refero_skill/blob/master/skills/refero-design/references/anti-ai-slop.md | skill |
| S24 | Capital & Compute — *How to Fix AI Slop in Web Design, Tell by Tell* | https://capitalandcompute.net/blog/fix-ai-slop-design/ | synthèse des skills |

Skills anti-slop existants repérés (pour le brouillon de skill) : `miqdadbadjuber/anti-slop`, `iamneilroberts/claude-skills/unslop-ui`,
`funboy322/avoid-ai-design` (67 tells), `ferousco-dev/anti-slop-design`, Anthropic `frontend-design` (S1), Refero (S23).

## 2. Les marqueurs, par famille

Colonne « Sources » = sources qui citent le marqueur (numéros du tableau ci-dessus). Le compte est un **minimum** : seules les
sources réellement lues sont comptées.

### 2.1 Couleur et effets
| Marqueur | Sources (nb) | Correction recommandée |
|---|---|---|
| Dégradé violet / indigo / rose (fond, bouton, hero) | S1, S2, S4, S5, S7, S8, S9, S10, S11, S12, S13, S16, S17, S20, S23 (**15**) | Une couleur dominante choisie pour le sujet + un accent net (S2). |
| Halos / blobs flous colorés derrière le hero | S4, S5, S7, S9, S10, S11, S12, S13 (**8**) | Fond plat ou motif lié au sujet (papier, trame, filets) ; pas de lumière décorative. |
| Verre dépoli (backdrop-blur) sur cartes/en-tête | S4, S5, S7, S9, S10, S12, S13, S20 (**8**) | Surfaces opaques, filets. |
| Texte en dégradé | S4, S5, S7, S9, S10, S12, S13, S20 (**8**) | Couleur unie. |
| **2ᵉ vague** : crème + serif contrasté + accent terracotta/corail (« réponse automatique à : ne fais pas IA ») | S1, S4, S5, S6, S10, S23, S24 (**7**) | Ne pas remplacer un défaut par le défaut suivant : partir du sujet. |
| Néon sur fond sombre | S4, S7, S10 | — |
| Ombres colorées / lueur sous les boutons | S8, S4 | Ombres neutres ou aucune. |

### 2.2 Typographie
| Marqueur | Sources (nb) | Correction recommandée |
|---|---|---|
| Inter (ou Geist, Roboto, Poppins) partout | S1, S2, S3, S4, S5, S7, S10, S12, S13, S14, S17, S18, S19, S20 (**14**) — étude S17 : 59 % des apps Lovable | Duo typographique avec des rôles distincts ; police moins vue ; si Inter, réglages (chasse, graisse) assumés. |
| **Un mot du titre en italique serif / autre couleur** (« italic serif wink ») | S1 (via S24), S4, S5, S12, S23 (**5+**) | Titre d'une seule voix ; la distinction vient de la mise en page, de l'échelle ou d'un filet. |
| Serif comme raccourci « premium / éditorial » | S4, S10, S23 | Serif seulement si le sujet est éditorial **et** que la mise en page l'est aussi. |
| Sur-titre (« eyebrow ») en capitales espacées au-dessus de chaque titre | S1, S4, S24 (**3**) | Ligne de métadonnées utile (source, année) en casse normale, ou rien. |
| Chaînes de métadonnées jointes par des points médians « A · B · C » | S1 | Ponctuation ordinaire ou colonnes. |
| Monospace décoratif pour petites étiquettes | S1, S4 | Mono seulement pour des chiffres/du code, avec une raison. |
| Trop de tailles/graisses proches | S4, S7, S8, S10 | Échelle courte, écarts nets. |

### 2.3 Mise en page et composants
| Marqueur | Sources (nb) | Correction recommandée |
|---|---|---|
| Pastille arrondie (badge pill) au-dessus du H1 | S4, S5, S10, S12, S13, S14 (**6**) | Supprimer ; méta en ligne. |
| Cartes partout, cartes imbriquées, même rayon + même ombre douce | S1, S4, S8, S10, S14, S15, S23 (**7**) | Grouper par filets et espaces ; carte seulement si l'élément est interactif (S23). |
| **Bande de couleur de 3-4 px sur le bord gauche de chaque carte** (décorative) | S4, S10, S23 (**3**) | Seulement si elle code un statut. |
| Rangée de 3 cartes icône identiques | S4, S5, S7, S8, S10, S11, S13, S15, S16 (**9**) | Liste, tableau, prose. |
| **Rangée de 4 cartes KPI** de même poids | S4, S20 (**2**) | Hiérarchiser : un chiffre principal, les autres en liste ; donner une comparaison. |
| Tout arrondi / tout en pilule | S4, S5, S7, S8, S10 (**5**) | Choisir un rayon, contraster angles vifs et doux. |
| Barre de navigation flottante arrondie « pilule » | S4 | En-tête pleine largeur souligné d'un filet. |
| Grille pointillée/millimétrée décorative derrière le hero | S4, S10 (**2**) | Motif seulement s'il sert (ex. fond de graphe). |
| Style « une de journal » : filets fins, zéro rayon, colonnes denses | S1, S4 (**2**) | Acceptable si le brief le demande ; sinon éviter la copie de journal. |
| Tout centré | S5, S8, S15 | Un axe d'alignement à gauche. |
| Bento sans raison | S4, S5, S7 | — |

### 2.4 Icônes
| Marqueur | Sources (nb) | Correction |
|---|---|---|
| Lucide par défaut dans tous les boutons/onglets | S7, S9, S14, S15, S22 (**5**) | Moins d'icônes ; icônes dessinées pour la marque ; trait accordé au texte. |
| Emoji comme icônes | S4, S5, S8, S9, S11, S20, S23 (**7**) | Aucun emoji décoratif. |

### 2.5 Mouvement
| Marqueur | Sources (nb) | Correction |
|---|---|---|
| Fondu + glissement vers le haut sur chaque section / au scroll | S14, S15 (**2**) | **Une** animation signature liée au sujet ; le reste statique ou retour d'état. |
| Point « LIVE » qui pulse, mouvement décoratif | S4, S10, S20 | Aucun. |
| Anthropic recommande un moment fort orchestré plutôt que des micro-animations dispersées | S2, S3 | — |

### 2.6 Texte (copy)
| Marqueur | Sources (nb) | Correction |
|---|---|---|
| Verbes creux : seamless, unlock, empower, supercharge, révolutionner | S5, S10, S11, S15 | Verbe concret, fait vérifiable. |
| Tiret cadratin en excès | S9, S10, S20 (**3**) | Virgule, deux-points, parenthèses ; garder le tiret pour les incises utiles. |
| Titre « interchangeable » (test du remplacement du nom) | S5, S12 | Question ou fait propre au sujet. |
| Chiffres ronds non sourcés | S5, S12 | Toujours source + unité + date. |

### 2.7 Visualisation de données
| Marqueur | Sources (nb) | Correction |
|---|---|---|
| Une couleur par barre dans un graphe à une série | S4 | Une couleur, sauf mise en évidence expliquée. |
| Aires empilées à dégradé | S4 | Aplat. |
| Grille grise pointillée par défaut | S4 | Grille discrète ou supprimée, valeurs en bout de barre. |
| Chiffres sans contexte/comparaison | S20, S21 (**2**) | Donner référence, période, source. |
| Chaque carte KPI a sa couleur (« sapin de Noël ») | S21 | Couleur réservée à la réponse. |

### 2.8 Piège final
| Marqueur | Source | Correction |
|---|---|---|
| « Tous les tells retirés, rien mis à la place » : page polie mais vide, prévisible | S4 | Ajouter **une signature** propre au sujet. |
| Moyenner des références fortes jusqu'au point le moins risqué | S23 | Choisir **une** direction et garder ses traits signature. |

## 3. Audit de notre site (état 35aa6dc, boucle 7)

Captures de référence : `screenshots/design/pour-nathan/slop-avant-*.png` (12 vues : 3 sujets × Simple/Détaillé × 390/1280).

| # | Marqueur coché | Où, chez nous | Gravité |
|---|---|---|---|
| A1 | **2ᵉ vague crème + serif + corail** | `--c-paper: #f6f4ee` (quasi #F4F1EA cité par S1), titres Fraunces, accent corail `#e2552d` | **forte** |
| A2 | **Mot/ligne du titre en italique coloré** | h1 : 2ᵉ moitié en `<em>` italique bleu (« à l'étranger ? ») ; logo « *mon argent* » italique bleu | **forte** |
| A3 | **Pastille au-dessus du titre** + capitales espacées + point médian | `.ui-eyebrow` « AIDE PUBLIQUE AU DÉVELOPPEMENT · 2024 » | **forte** |
| A4 | **Halos dégradés flous** bleu/rose en haut à droite | `.ui-hero__glow` (2 radial-gradients + blur) | moyenne |
| A5 | **4 cartes KPI** égales | Hero Simple des 3 sujets (`.ui-metrics`) | **forte** |
| A6 | **Bande bleue 4 px à gauche** de chaque carte métrique (décorative) et des encarts `.ui-explain` | `.ui-metric::before` | moyenne |
| A7 | **Inter** pour le corps et l'interface | `--font-body` | moyenne (atténuée par Fraunces en titres, mais Fraunces = serif 2ᵉ vague) |
| A8 | **Cartes arrondies + bordure + ombre douce** partout (rayon 16 px) | `.ui-card`, `.ui-metric` | moyenne |
| A9 | **Onglets en pilule** dans des conteneurs pilule | `.ui-tabs`, `.ui-tab__pill`, `.ui-theme-toggle` | moyenne |
| A10 | **Lucide** dans les onglets (Globe2, Gavel, Armchair, LayoutGrid, TableProperties), recherche, thème | `App.tsx`, vues | faible-moyenne |
| A11 | Sur-titres de cartes en capitales espacées + point médian | `.ui-card__kicker` « VUE D'ENSEMBLE · 2024 », « CLASSEMENT · 2025 » | moyenne |
| A12 | En-tête translucide flouté | `.ui-header` backdrop-filter | faible |
| A13 | Fondu + translation sur toutes les cartes au scroll, titre révélé mot par mot avec flou | `Reveal`, `Card`, `Words` (flou) | moyenne |
| A14 | Tirets cadratins dans les titres de cartes | « Table pays — APD nette 2024 », libellés « PSE — APD nette 2024 » | faible (usage typographique français acceptable, à réduire) |

**Ce qui n'est pas slop chez nous (crédits d'honnêteté, S5)** : chiffres réels et sourcés (OCDE, DECP, pièces de marchés),
unités affichées, limites dites explicitement (« Échantillon minuscule »), titres sous forme de questions propres au sujet,
alignement à gauche, pas d'emoji, pas de faux témoignage.

**Verdict** : le site évite la 1ʳᵉ vague (violet, Inter seul) mais **coche nettement la 2ᵉ vague** (crème + Fraunces + corail +
italique coloré + pastille) et le kit « cartes KPI ». Environ 8 à 10 marqueurs visibles sur le premier écran.

## 4. Directions d'identité proposées

Contraintes : polices libres (OFL), rien de payant, **ne pas imiter l'État** (pas de Marianne, pas de bloc Marianne, pas de
bleu-France `#000091` ni de rouge Marianne `#e1000f` du DSFR), garder Simple/Détaillé, sombre, accessibilité.

### Direction A — « Le ticket de caisse » (retenue)
- **Idée** : le nom du projet pose une question de reçu : *combien, pour quoi, à qui ?* Le ticket de caisse est l'objet
  quotidien qui répond à cette question. Les chiffres deviennent des **lignes de ticket** (libellé …… montant), les prix
  unitaires une addition, les sources un tampon de provenance.
- **Typo** : **Archivo Narrow** (titres, chiffres clés : grotesque condensée d'affiche/formulaire, très lisible en gros) +
  **Atkinson Hyperlegible Next** (texte courant, conçue pour la lisibilité) + **Courier Prime** (lignes de ticket, chiffres
  de tableau). Toutes OFL via fontsource.
- **Couleur** : papier légèrement grisé neutre `#f3f2ee` (pas crème chaud), encre noire `#1a1a17`, **bleu d'encre `#1e3f8f`**
  (distinct du bleu-France), **rouge tampon `#b8321e`** (mise en évidence, au-dessus d'un seuil), filets noirs.
- **Motifs** : filet double de registre, pointillés de conduite entre libellé et montant, **bord dentelé** (découpe du ticket)
  en bas du bloc de chiffres, hachures réservées aux catégories « hors périmètre / estimation ».
- **Mouvement signature** : le ticket « sort » (impression ligne par ligne) une seule fois au chargement.
- Maquette : `docs/identite/direction-a-ticket.html` + `direction-a-ticket-1280.png`.

### Direction B — « La gazette d'enquête » (écartée)
- Manchette centrée façon quotidien, Newsreader / Libre Caslon, colonnes, filets fins, rouge éditorial.
- Maquette : `docs/identite/direction-b-gazette.html` + `direction-b-gazette-1280.png`.
- **Pourquoi écartée** : S1 et S4 listent le style « broadsheet » (filets fins, colonnes denses) parmi les défauts de la
  2ᵉ vague ; la manchette centrée et le mot en italique rouge du titre reproduisent le marqueur « accent italique » ; et
  elle ressemble à un journal existant plus qu'à un outil citoyen.

### Choix : A
1. Elle est **tirée du sujet** (l'argent, le reçu, le prix unitaire) et non d'une esthétique à la mode.
2. Elle sort des deux vagues : ni violet/Inter, ni crème/serif/terracotta.
3. Elle donne une **signature** reconnaissable (lignes pointillées + bord dentelé + chiffres machine à écrire) qui
   répond au piège « rien mis à la place » (S4).
4. Risques maîtrisés : pas de faux code-barres, pas de tampon décoratif, pas de capitales partout (lisibilité), pas de
   monospace pour le texte courant ; on évite bleu-France et rouge Marianne.

## 5. Plan de correction (phase 2)
1. Tokens : papier neutre, encre, bleu d'encre, rouge tampon ; rayons réduits (0–4 px) ; ombres supprimées ; typo Archivo Narrow / Atkinson / Courier Prime.
2. Hero : retirer halo, pastille, italique coloré ; ligne de méta « sujet — année — source » en casse normale entre deux filets.
3. Métriques : transformer les 4 cartes en **un ticket** (lignes libellé …… valeur), bord dentelé.
4. Cartes : filets en haut plutôt que boîtes ; sur-titres en casse normale.
5. Navigation : onglets soulignés (filet rouge) au lieu de pilules ; icônes Lucide retirées des onglets.
6. Motion : une animation signature (impression du ticket), suppression des fondus systématiques ; reduced-motion respecté.
7. Copy : réduire les tirets cadratins dans les titres.
8. Thème sombre : « papier carbone » (fond charbon, encre claire), mêmes rôles de couleur.

## 6. Avant / après

Avant = état 35aa6dc (boucle 7). Après = refonte « ticket de caisse ». Serveur frais, 2 s d'attente, mêmes 12 vues.

### Aide, Simple, 1280
- Avant : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-avant-aide-simple-1280.png`
- Après : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-apres-aide-simple-1280.png`
- **Marqueur slop corrigé** : Halos flous bleu/rose, pastille en capitales, 2ᵉ moitié du titre en italique bleu, 4 cartes KPI à bande bleue, onglets en pilule, logo « pièce ».
- **Ce qui a changé** : Hero en deux colonnes : métadonnées en une phrase, titre d'une seule voix en Archivo Narrow ; les 4 KPI deviennent un **ticket** (lignes pointillées, bord dentelé) ; onglets soulignés en rouge tampon ; logo ticket.
- **Pourquoi c'est plus identitaire** : Le ticket est l'objet même de la question « où va mon argent » : la signature vient du sujet, pas d'un effet à la mode.

### Aide, Simple, 390
- Avant : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-avant-aide-simple-390.png`
- Après : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-apres-aide-simple-390.png`
- **Marqueur slop corrigé** : Même cumul de marqueurs sur mobile ; 4 cartes en grille 2×2.
- **Ce qui a changé** : Métadonnées sur une ligne, titre en trois lignes lisibles, ticket sous le titre avec bord dentelé.
- **Pourquoi c'est plus identitaire** : Garde la signature sur petit écran sans empiler des boîtes.

### Aide, Détaillé, 1280
- Avant : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-avant-aide-detaille-1280.png`
- Après : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-apres-aide-detaille-1280.png`
- **Marqueur slop corrigé** : Sommaire en pilules, titre de carte « Table pays — APD nette 2024 » (tiret cadratin), carte arrondie + ombre.
- **Ce qui a changé** : Sommaire en onglets soulignés, « Table pays : APD nette 2024 », carte à filet noir en haut.
- **Pourquoi c'est plus identitaire** : Langage de registre/ticket cohérent dans le mode Détaillé.

### Aide, Détaillé, 390
- Avant : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-avant-aide-detaille-390.png`
- Après : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-apres-aide-detaille-390.png`
- **Marqueur slop corrigé** : Pilules du sommaire, pastille au-dessus du titre.
- **Ce qui a changé** : Sommaire souligné, métadonnées en casse normale.
- **Pourquoi c'est plus identitaire** : Moins de « chrome » de template, plus de place pour les données.

### Marchés, Simple, 1280
- Avant : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-avant-marches-simple-1280.png`
- Après : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-apres-marches-simple-1280.png`
- **Marqueur slop corrigé** : 4 cartes KPI égales, halo, italique coloré.
- **Ce qui a changé** : Ticket « Commande publique 2025 » à droite du titre ; barres à bouts carrés.
- **Pourquoi c'est plus identitaire** : Les taux se lisent comme les lignes d'un reçu, avec leur précision dessous.

### Marchés, Simple, 390
- Avant : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-avant-marches-simple-390.png`
- Après : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-apres-marches-simple-390.png`
- **Marqueur slop corrigé** : Cartes KPI 2×2 avec bande latérale.
- **Ce qui a changé** : Ticket pleine largeur, lignes libellé …… valeur.
- **Pourquoi c'est plus identitaire** : Une seule forme reconnaissable pour tous les chiffres clés.

### Marchés, Détaillé, 1280
- Avant : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-avant-marches-detaille-1280.png`
- Après : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-apres-marches-detaille-1280.png`
- **Marqueur slop corrigé** : Sur-titre « Données · 2025 », cartes arrondies.
- **Ce qui a changé** : Sur-titre « Données, 2025 » en mono, filet noir en haut de carte.
- **Pourquoi c'est plus identitaire** : Typographie de ticket pour les métadonnées, sans capitales espacées.

### Marchés, Détaillé, 390
- Avant : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-avant-marches-detaille-390.png`
- Après : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-apres-marches-detaille-390.png`
- **Marqueur slop corrigé** : Idem mobile.
- **Ce qui a changé** : Idem mobile, cartes par ligne conservées.
- **Pourquoi c'est plus identitaire** : Cohérence avec la direction sans perdre le travail mobile de la boucle 7.

### Prix, Simple, 1280
- Avant : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-avant-prix-simple-1280.png`
- Après : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-apres-prix-simple-1280.png`
- **Marqueur slop corrigé** : 4 KPI en cartes, « ? » du titre en italique bleu, fourchettes en petites boîtes.
- **Ce qui a changé** : Ticket « Prix unitaires », titre d'une voix, fourchettes par année en lignes pointillées.
- **Pourquoi c'est plus identitaire** : Les prix unitaires sont littéralement des lignes de ticket.

### Prix, Simple, 390
- Avant : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-avant-prix-simple-390.png`
- Après : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-apres-prix-simple-390.png`
- **Marqueur slop corrigé** : Idem mobile.
- **Ce qui a changé** : Ticket sous le titre, bord dentelé visible.
- **Pourquoi c'est plus identitaire** : Signature conservée sur mobile.

### Prix, Détaillé, 1280
- Avant : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-avant-prix-detaille-1280.png`
- Après : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-apres-prix-detaille-1280.png`
- **Marqueur slop corrigé** : Onglets de catégorie en pilule, pastille au-dessus du titre.
- **Ce qui a changé** : Onglets de catégorie soulignés, métadonnées en casse normale.
- **Pourquoi c'est plus identitaire** : Même vocabulaire graphique que la navigation principale.

### Prix, Détaillé, 390
- Avant : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-avant-prix-detaille-390.png`
- Après : `/workspace/depenses-etat/screenshots/design/pour-nathan/slop-apres-prix-detaille-390.png`
- **Marqueur slop corrigé** : Pilules, cartes dans la carte, pastille.
- **Ce qui a changé** : Onglets soulignés, fourchettes en lignes de ticket.
- **Pourquoi c'est plus identitaire** : Moins de boîtes imbriquées (marqueur « cartes dans les cartes »).

### Bilan contre la checklist
- Corrigés : 2ᵉ vague crème/serif/corail (papier neutre, Archivo Narrow, rouge tampon), italique coloré du titre et du logo, pastille au-dessus du titre, halos, 4 cartes KPI + bande latérale, Inter, cartes arrondies + ombre, pilules (onglets, sommaire), Lucide dans les onglets, en-tête flouté, apparitions au scroll, tirets cadratins et points médians des titres.
- Signature ajoutée (piège « rien mis à la place ») : ticket avec pointillés de conduite et bord dentelé, filet double de registre, logo ticket.
- Restent, mineurs : badges de fiabilité légèrement arrondis ; avertissement jaune teinté ; animation de bascule sujet/mode (0,22 s) conservée.
