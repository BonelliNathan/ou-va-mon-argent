---
name: design-anti-ai-slop
description: À utiliser pour toute création ou refonte d'interface — site, landing, app, dashboard, deck HTML, page de doc. Donne la liste des marqueurs qui font passer un rendu pour « AI slop » (1ʳᵉ vague violet/Inter et 2ᵉ vague crème/serif/terracotta), les alternatives, et un processus de vérification par captures et auto-critique avant de livrer.
---

# Design anti « AI slop »

Objectif : un rendu qui a l'air **décidé pour ce sujet**, pas produit par défaut. Retirer les marqueurs ne suffit pas :
il faut mettre **une signature** à la place (sinon : « page polie mais vide »).

## 1. Avant de coder : la direction (obligatoire)
1. Écris en 3 lignes **ce que le sujet a de propre** (objet, métier, public, matière : reçu, carte, registre, atelier, affiche…).
2. Propose **2 directions** maximum, fais-en une maquette rapide (HTML statique) et capture-la.
3. Choisis-en une et justifie. Test : *« si je change le logo, est-ce que ça pourrait être le site d'un autre ? »* Si oui, recommence.
4. Écris les tokens (4–6 couleurs nommées avec leur **rôle**, 2 polices aux rôles distincts, rayons, filets) avant les composants.

## 2. Checklist des marqueurs à éviter
Un marqueur seul ne condamne pas ; **3 ou plus sur un même écran = à corriger**.

**Couleur / effets**
- [ ] Dégradé violet / indigo / rose.
- [ ] Halos, blobs flous, lueurs colorées décoratives.
- [ ] Verre dépoli (backdrop-blur) sur des cartes.
- [ ] Texte en dégradé.
- [ ] **2ᵉ vague** : fond crème + serif contrasté + accent terracotta/corail, choisi « pour ne pas faire IA ».
- [ ] Noir + un seul néon (vert acide, vermillon).

**Typographie**
- [ ] Inter / Geist / Roboto / Poppins pour tout.
- [ ] **Un mot du titre en italique serif ou d'une autre couleur.**
- [ ] Serif comme raccourci « premium ».
- [ ] Sur-titre en CAPITALES ESPACÉES au-dessus de chaque titre.
- [ ] Métadonnées jointes par « · ».
- [ ] Monospace décoratif.

**Mise en page**
- [ ] Pastille (pill badge) au-dessus du H1.
- [ ] Cartes partout, cartes imbriquées, même rayon + même ombre douce.
- [ ] **Bande colorée de 3–4 px sur le bord gauche des cartes**, sans statut à coder.
- [ ] 3 cartes icône identiques ; rangée de 4 KPI de même poids.
- [ ] Tout arrondi / tout en pilule (onglets, nav flottante).
- [ ] Grille millimétrée décorative ; style « une de journal » non demandé.
- [ ] Tout centré.

**Icônes / mouvement**
- [ ] Lucide par défaut partout ; emoji comme icônes.
- [ ] Fondu + glissement vers le haut sur chaque section ; titre révélé mot par mot avec flou.
- [ ] Point « live » qui pulse.

**Texte**
- [ ] seamless, unlock, empower, supercharge, révolutionner, « dans un monde où… ».
- [ ] Tirets cadratins en rafale.
- [ ] Titre interchangeable ; chiffres non sourcés.

**Données**
- [ ] Une couleur par barre dans une série unique ; aires à dégradé ; chiffres sans comparaison ni source.

## 3. Alternatives (choisir selon le sujet)
- Palette : une dominante + un accent **avec un rôle écrit** (ex. rouge = au-dessus du seuil). Éviter bleu-France/rouge Marianne si on ne veut pas imiter l'État.
- Typo : duo libre (OFL) moins vu — grotesque condensée + grotesque lisible ; serif de presse ; mono réservé aux chiffres d'un « reçu ».
- Structure : filets et espaces plutôt que boîtes ; listes/tableaux plutôt que cartes ; un chiffre principal + secondaires.
- Motifs : tirés du sujet (bord dentelé de ticket, pointillés de conduite, tampon de source), jamais décoratifs gratuits.
- Mouvement : **une** animation signature liée au sujet + retours d'état ; `prefers-reduced-motion` respecté.
- Icônes : peu, ou dessinées pour la marque.

## 4. Processus de vérification (boucle)
1. Construire → **capturer** (serveur frais, attendre ~2 s) en 390 px et 1280 px, clair et sombre si présent.
2. **Relire les PNG à l'œil** et passer la checklist ci-dessus écran par écran ; noter chaque marqueur coché.
3. Auto-critique à voix haute : *« Est-ce que ça ressemble à un template v0 / Lovable / shadcn ? »*, *« Est-ce la 2ᵉ vague crème-serif ? »*,
   *« Quelle est la signature ? »*, *« Pourquoi cette couleur, cette police ? »*.
4. Corriger → recapturer. Au moins 2 boucles.
5. Garder : accessibilité (axe 0 violation, contrastes AA), pas de débordement horizontal, `prefers-reduced-motion`, aucun chiffre inventé.
6. Livrer un **avant / après** avec, pour chaque paire, le marqueur corrigé et pourquoi c'est plus identitaire.

## 5. Sources clés
- Anthropic, skill frontend-design (liste les 2 vagues) : https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md
- Anthropic, Prompting for frontend aesthetics : https://platform.claude.com/cookbook/coding-prompting-for-frontend-aesthetics
- Slop Patterns (562 motifs) : https://sloppatterns.com/
- AI Slop Websites, 39 tells : https://aislopwebsites.com/tells/ ; 2ᵉ vague : https://aislopwebsites.com/tells/second-gen-defaults/
- Refero, Anti-AI-Slop Guide : https://github.com/referodesign/refero_skill/blob/master/skills/refero-design/references/anti-ai-slop.md
- Bad HTML, 30 signs : https://badhtml.com/ai-slop-website-design/
- Designpixil, étude 832 sites : https://designpixil.com/blog/vibe-coded-apps-design-study
- Dashboard Templates, tells d'un dashboard IA : https://getdashboardtemplates.com/blog/ai-generated-dashboard-tells
- Sailop, 35 fixes : https://sailop.com/blog/de-ai-your-lovable-v0-bolt-site
