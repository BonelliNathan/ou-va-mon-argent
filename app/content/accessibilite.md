# Déclaration d’accessibilité

> **État de conformité : partiellement conforme (non audité officiellement).** Le site « Où va mon argent » n’a pas fait l’objet d’un audit de conformité au RGAA réalisé par un tiers. Le niveau indiqué repose sur nos propres tests, décrits ci-dessous.

Nathan Bonelli s’engage à rendre le site « Où va mon argent » accessible, en suivant le référentiel général d’amélioration de l’accessibilité (RGAA, version 4.1.2), qui reprend les règles internationales WCAG 2.1 de niveau AA. Le site est un projet personnel et citoyen : il n’est pas soumis à l’obligation légale de l’article 47 de la loi du 11 février 2005, mais il suit le référentiel par choix.

Cette déclaration s’applique à toutes les pages du site.

## Ce qui a été vérifié

Tests réalisés le 4 décembre 2026, sur toutes les pages, en thème clair et en thème sombre, sur mobile (390 px) et ordinateur (1 280 px) :

- **Test automatique** axe-core (règles WCAG 2.0, 2.1 et 2.2, niveaux A et AA) : aucune erreur.
- **Clavier** : toutes les fonctions sont utilisables au clavier ; le lien « Aller au contenu » et le sommaire du mode détaillé fonctionnent ; le focus est visible et n’est pas caché par l’en-tête.
- **Zoom et petits écrans** : pas de défilement horizontal à 320 px de large (zoom 400 %) ; espacement du texte modifiable sans perte.
- **Graphiques** : chaque graphique a un tableau de données équivalent (« Voir les données en tableau »).
- **Formulaire du simulateur** : étiquettes liées, aide reliée au champ, message d’erreur en cas de saisie invalide, résultat annoncé aux lecteurs d’écran.
- **Mouvement** : les animations s’arrêtent si le système demande moins de mouvement.

## Contenus non accessibles ou non vérifiés

- **Pas de test complet avec un lecteur d’écran réel** (NVDA, VoiceOver, TalkBack) : seule la structure (titres, zones, noms des éléments) a été vérifiée par des outils.
- **Contrastes des graphiques en thème sombre** : vérifiés par l’outil automatique, pas encore à la main sur toutes les couleurs.
- **Liens vers des documents externes** (PDF de marchés publics, sites officiels) : leur accessibilité ne dépend pas de ce site.
- **Version facile à lire** : rédigée selon les règles européennes du FALC, mais pas encore relue par des personnes en situation de handicap intellectuel.

## Environnement de test

Chrome (dernière version) avec Playwright et axe-core ; tailles d’écran 320, 390, 640 et 1 280 px.

## Retour d’information et contact

Si tu n’arrives pas à accéder à un contenu ou à un service, signale-le en ouvrant un ticket sur le [dépôt GitHub du projet](https://github.com/BonelliNathan/ou-va-mon-argent/issues). Nous chercherons une solution, ou une autre façon d’obtenir l’information.

## Voies de recours

Si tu as signalé un défaut d’accessibilité sans obtenir de réponse satisfaisante, tu peux saisir le [Défenseur des droits](https://www.defenseurdesdroits.fr/) : formulaire en ligne, délégué de ta région, ou courrier gratuit (Défenseur des droits, Libre réponse 71120, 75342 Paris CEDEX 07).

Déclaration établie le 4 décembre 2026.
