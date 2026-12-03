# Challenge à voix haute

Journal tenu pendant le travail, heure de Paris (Europe/Paris). Chaque entrée force un dig supplémentaire : on ne s'arrête pas au premier chiffre « qui a l'air bon ».

## [11:49] Pass 1 — Les communes sont-elles vraiment dans les sources déjà listées ?

- Constat : le dépôt a une catégorie « collectivités » (OFGL, DGCL) dans sources.json, mais index.html ne montre aucune commune, aucun euro par habitant, aucun chapitre 012.
- Challenge : « Vous dites couvrir les collectivités, mais où est le budget de ma mairie ? Un journaliste hostile dirait : vous avez listé un lien, vous n'avez pas ouvert les 35 000 comptes. »
- Digue déclenchée par : OFGL « ofgl-base-communes » annonce 21,8 millions de lignes (2018-2025) — trop gros pour un catalogue, parfait pour un connecteur + un échantillon.
- Action : inspecter les agrégats OFGL 2024, télécharger un échantillon multi-communes (gros + moyen + petit), vérifier charges de personnel et dépenses de fonctionnement par habitant.
- Résultat : (en cours)

## [11:49] Pass 1 — Les marchés publics du catalogue sont-ils exploitables ligne à ligne ?

- Constat : DECP, BOAMP, TED sont déjà dans sources.json avec des tests 200/403.
- Challenge : « Qui remporte les appels d'offres, et pourquoi une chaise à 650 € ? Le catalogue ne croise ni SIRENE ni prix unitaire. La Cour des comptes demanderait le taux de marchés sans mise en concurrence et les récidivistes. »
- Digue déclenchée par : DECP donne presque toujours le montant du marché, presque jamais le prix unitaire — contradiction avec la question « chaise 650 € vs 70 € ».
- Action : télécharger un échantillon DECP (un département ou 10 grandes villes), croiser SIREN des attributaires, calculer concentration et procédures sans concurrence ; chercher UGAP, OECP, CRC sur les prix.
- Résultat : (en cours)

## [11:49] Pass 1 — Les salaires et élus sont absents du site

- Constat : aucune grille indiciaire, aucun top 10 des rémunérations, aucune indemnité d'élu dans index.html.
- Challenge : « Comment expliquer l'argent public sans masse salariale ? Les charges de personnel (chapitre 012) sont souvent le premier poste d'une commune. »
- Digue déclenchée par : loi 2019-828 art. 37 (publication des 10 plus hautes rémunérations) — soit c'est publié, soit c'est un trou documenté.
- Action : trouver grilles DGAFP, SIASP Insee, barem des indemnités d'élus, HATVP open data, publications art. 37.
- Résultat : (en cours)


## [11:55] Pass 1 — résultat OFGL (communes)

- Constat : `ofgl-base-communes-consolidee` (Licence Ouverte) contient les agrégats 2018-2025 pour ~35 000 communes.
- Challenge : « Un total national ne prouve pas qu'on peut ouvrir le budget d'une mairie. »
- Digue déclenchée par : agrégat « Frais de personnel » = **45,33 Md€** en 2024 pour les communes (somme OFGL) ; à Paris **2 881 M€** soit **1 340 €/hab**, contre Dijon **557 €/hab**.
- Action : échantillon de 13 grandes villes sauvegardé ; connecteur OFGL à écrire.
- Résultat : `/workspace/etat-depenses/p5/ofgl_sample_big.json` ; totaux 2024 dans `ofgl_agregats_2024.json`. Dépenses de fonctionnement communes 2024 : **85,01 Md€**. Achats et charges externes : **23,17 Md€**.

## [11:56] Pass 1 — résultat DECP (échantillon mensuel)

- Constat : fichier consolidé `decp-2026-12.json` (56,8 Mo, 28 253 marchés) téléchargé depuis data.gouv.
- Challenge : « Qui gagne, avec quelle concurrence, et où est le prix de la chaise ? »
- Digue déclenchée par :
  - **20,5 %** des marchés de l'échantillon n'ont reçu **qu'une seule offre** ;
  - **7,8 %** sont passés **sans publicité ni mise en concurrence** ;
  - les marchés « mobilier » sont des accords-cadres à **centaines de k€ / M€**, jamais un prix unitaire de chaise ;
  - champs DECP : `montant`, `formePrix` (Unitaire/Forfaitaire), **pas de ligne article**.
- Action : analyser concentration ; croiser SIREN des gros titulaires ; chercher UGAP / CRC / questions parlementaires pour le cadre « 650 € vs 70 € ».
- Résultat : `decp_analyse_sample.json`. Top titulaires de l'échantillon (SIREN résolus) : SCC France, TotalEnergies Électricité, ENGIE, EDF, Moongroup, Volterres, SPIE Citynetworks. Stats nationales Colmo (1er déc. 2026) : **1,90 M marchés**, **29 491 acheteurs**, **220 388 titulaires**.

## [11:56] Pass 1 — chaise 650 € : première digue

- Constat : DECP ne peut pas démontrer un prix unitaire de chaise.
- Challenge : « Alors d'où sortir le chiffre 650 € vs 70 € sans inventer ? »
- Digue déclenchée par : question AN 12593 (chaise « près de 1 000 € » vs 500 € chez un particulier, hôpital de Bagnères-de-Bigorre — allégation parlementaire, pas un audit) ; réponse AN 11531 : panier UGAP **-29 %** vs concurrence sur fournitures de bureau strictement comparables ; coût moyen d'une procédure adaptée **6 800 €** (rapport Ravignon, cité dans la réponse).
- Action : documenter le cadre factuel (normes, installation, procédure, UGAP) ; chercher mandats/grand livre communaux et catalogue UGAP ; CRC/Cour.
- Résultat : (suite Pass 2)


## [12:00] Pass 2 — avocat du diable écrit

- Constat : Pass 1 a des chiffres solides (OFGL, DECP mois, Paris subventions, point d'indice, Rouen art. 37) mais des généralisations dangereuses.
- Challenge : voir `docs/challenge-pass2.md` (exhaustivité, grain, reproductibilité, regard Cour des comptes).
- Digue déclenchée par : (1) fichier DECP « 2026-12 » contenant des marchés datés 2024 ; (2) écart Paris/Dijon personnel sans explication UI ; (3) absence totale de prix unitaire ; (4) art. 37 non centralisé.
- Action : Pass 3 — corriger les libellés d'échantillon, brancher l'UI, chercher mandats communaux + barem élus + DGCL liens art. 37, tenter un second mois DECP ou stats Colmo seulement.
- Résultat : fichier challenge-pass2.md rédigé ; connecteurs 7 OK / 2 KO (ugap, oecp).

## [12:01] Pass 2 — Paris subventions vs OFGL

- Constat : OFGL Paris subventions droit privé 309,9 M€ (2024).
- Challenge : « Est-ce le même périmètre que open data Paris ? »
- Digue déclenchée par : API Paris → **297,1 M€** votés sur 6 903 dossiers en 2024.
- Action : garder les deux avec mention « voté ≠ versé » et « personnes de droit privé ≠ associations seules ».
- Résultat : `data/communes/paris_subventions_top_2024.json` ; écart ~4 % explicable par le périmètre.


## [12:05] Pass 3 — CIC 2025 découvert après le challenge « accounts individuels figés en 2018 »

- Constat : Pass 2 disait que les comptes individuels data.gouv s'arrêtaient en 2018.
- Challenge : « Existe-t-il vraiment rien de plus récent ? »
- Digue déclenchée par : jeu **Comptes individuels des communes (fichier global) 2025** sur data.economie.gouv.fr (34 860 communes, maj sept. 2026).
- Action : connecteur `cic` ; croisement Paris perso ~2 844 M€ (CIC) vs 2 881 M€ (OFGL).
- Résultat : `data/communes/cic_2025_echantillon.json`. Les deux sources coïncident à ~1 %.

## [12:05] Pass 3 — art. 37 et barème élus

- Constat : pas de CSV national des 10 plus hautes rémunérations.
- Challenge : « Alors comment prouver un salaire public béton ? »
- Digue déclenchée par : pages dispersées (Rouen, Metz, Grenoble Métropole, MESR open data).
- Action : barème indemnités maires (Caisse des Dépôts PDF) + exemples Rouen/MESR.
- Résultat : `data/salaires/indemnites_elus_2024.json` ; Rouen 2025 somme top 10 = 869 596 € ; MESR 2025 = 1,97 M€.

## [12:06] Pass 3 — UI et connecteurs

- Action : onglets Communes / Marchés / Salaires ; 10 connecteurs (8 OK, 2 KO) ; API locale `api/serve.py`.
- Résultat : index.html régénéré ; captures preview communes/marchés/salaires.

