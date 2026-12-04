# SEO, référencement par les IA et accessibilité : état au 4 décembre 2026

Ce document dit ce qui est en place, comment le vérifier, et ce qui reste. Il est mis à jour à chaque changement
de structure (routes, pré-rendu, composants accessibles).

## 1. Ce qui rend le site trouvable

| Sujet | En place | Fichier |
|---|---|---|
| Une adresse par vue | `/`, `/aide/detaille/`, `/marches/`, `/marches/detaille/`, `/prix/`, `/prix/detaille/`, `/mon-argent/`, `/mon-argent/detaille/`, `/methode/`, `/questions-frequentes/`, `/donnees/`, `/accessibilite/`, `/lecture-facile/` (11 indexables) | `app/src/routes.ts` |
| Doublons | `/aide/` → canonique `/` ; `/prix/detaille/` et `/mon-argent/detaille/` → canonique de la vue Simple | `routes.ts` |
| Anciens liens `#aide/detaille` | redirigés vers le chemin (`history.replaceState`) | `App.tsx` (`legacyHash`) |
| HTML lisible sans JavaScript | pré-rendu Playwright au build : chaque page a 1 `h1`, un titre, une description, ≥ 80 mots | `app/scripts/prerender.mjs` |
| Titre, description, canonique, Open Graph | par page | `routes.ts`, `useHead` |
| Données structurées | `WebSite` partout ; `Dataset` pour Aide, Marchés, Prix ; `WebApplication` + `Dataset` pour le simulateur | `jsonLd()` dans `routes.ts` |
| `sitemap.xml` | 11 adresses | généré au build |
| `robots.txt` | tous les robots autorisés, y compris robots IA de recherche et d'entraînement (choix de Nathan) | généré au build |
| `llms.txt`, `llms-full.txt`, `index.md` par page | pour les assistants IA (Google les ignore ; coût nul) | généré au build |
| Données téléchargeables | `/donnees/aide-par-pays.csv`, `/donnees/ukraine-estimations.csv` | page Données |
| Adresse publique | une constante `SITE_URL` (+ `BASE_PATH`) | `app/site.config.mjs` |

Vérifier : `cd app && npm run build && curl -s http://127.0.0.1:4173/marches/ | grep -c '<h1'` après `npx vite preview`.

### Avant / après (texte visible sans JavaScript, comptage des mots du `<body>`, tableaux compris)

| Page | Avant (`#…`) | Après |
|---|---|---|
| Accueil `/` | 0 | 1 074 |
| `/aide/detaille/` | 0 | 4 148 |
| `/marches/` | 0 | 1 239 |
| `/marches/detaille/` | 0 | 6 241 |
| `/prix/` | 0 | 1 163 |
| `/mon-argent/` | 0 | 4 399 |
| `/methode/` | n'existait pas | 1 482 |
| Pages indexables distinctes | 1 | 11 |

## 2. Accessibilité : état RGAA 4.1.2 (principaux critères)

**Statut : partiellement conforme, non audité officiellement.** Tests faits : axe-core (WCAG 2 A/AA) sur 24 vues en
thème clair et 24 en sombre, 0 violation ; navigation clavier scriptée ; absence de débordement de 320 à 1440 px (40 vues).
Non fait : test avec lecteur d'écran (NVDA, VoiceOver), audit humain, relecture de la page Facile à lire par des personnes concernées.

| Critère RGAA | Sujet | État | Comment |
|---|---|---|---|
| 1.1 / 1.2 | Images porteuses d'information / décoratives | Conforme (testé axe) | logo et icônes `aria-hidden`, graphes `role="group"` avec `aria-label` |
| 3.1 | Information pas donnée par la seule couleur | Conforme | valeur écrite en bout de barre, légende |
| 3.2 | Contrastes texte | Conforme en clair et sombre (axe) | vérification manuelle du sombre conseillée |
| 4.x / 1.1 (WCAG 1.1.1, 1.3.1) | Alternative aux graphiques | Conforme | tableau « Voir les données en tableau » sous chaque graphe, `caption` + `th scope` |
| 5.4 / 5.6 / 5.7 | Tableaux : titre, en-têtes, association | Conforme | `caption` (13 tableaux), `scope="col"` / `scope="row"` |
| 6.1 / 6.2 | Liens explicites, intitulé présent | Conforme | navigation en vrais liens ; « Calcule-la » mène au simulateur |
| 7.1 / 7.3 | Scripts compatibles et contrôlables au clavier | Conforme (scripté) | barres focusables, Entrée/Espace |
| 7.5 | Messages de statut | Conforme | résultat du simulateur et de « Calculer ma part » en `role="status"`, lien copié annoncé |
| 8.3 / 8.5 / 8.6 | Langue, titre de page pertinent | Conforme | `lang="fr"`, titre propre à chaque page |
| 9.1 | Titres hiérarchisés | Conforme | 1 `h1` par page (contrôlé au build) |
| 10.7 | Focus visible | Conforme | anneau `--sh-focus` |
| 10.11 (WCAG 1.4.10) | Pas de défilement horizontal à 320 px | Conforme | `check:visual` 40/40 ; en-tête réorganisé sous 360 px |
| 10.x (WCAG 2.4.11) | Focus non masqué par l'en-tête collant | Conforme | `scroll-padding-top`, focus sur `<main>` après navigation |
| 11.1 / 11.2 | Champs étiquetés | Conforme | `<label>` englobant |
| 11.10 | Contrôle de saisie : erreurs et aides | Conforme | aide liée par `aria-describedby`, erreur explicite + `aria-invalid` |
| 12.1 / 12.2 | Plusieurs systèmes de navigation, cohérence | Conforme | en-tête, pied de page (Méthode, FAQ, Données, Facile à lire, Accessibilité) |
| 12.7 | Lien d'évitement | Conforme | « Aller au contenu » → `<main id="contenu">` (bug corrigé) |
| 13.x | Documents téléchargeables | Conforme | CSV ouverts, sans PDF propre au site |
| Déclaration | Page `/accessibilite/` | En place | statut honnête, contact par issue GitHub, Défenseur des droits |

## 3. Ce qui reste (hors code)

- Choisir l'hébergement et le domaine, puis fixer `SITE_URL` / `BASE_PATH` et publier.
- Après publication : Google Search Console, Bing Webmaster Tools, envoi du sitemap, test des résultats enrichis.
- Test lecteur d'écran (NVDA + Firefox, VoiceOver iOS) ; contraste du thème sombre vérifié à l'œil.
- Faire relire la page Facile à lire par des personnes concernées (règle FALC).
- Images de partage (`og-image`) : une seule pour tout le site.
- RGAA 5 attendu fin 2026 : revoir ce tableau à sa sortie.
