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


## [12:25] Pass 4 — quel département pour un deep-dive exhaustif ?

- Constat : on a un échantillon de 13 grandes villes et un mois DECP national, pas une maille « tout un département ».
- Challenge : « Montrez TOUTES les communes d'un département + qui gagne les marchés là-bas. Un journaliste local vérifierait commune par commune. »
- Digue déclenchée par : besoin d'open data riche (OFGL complet + DECP filtrable par lieu/acheteur + idéalement mandats).
- Action : sonder Loire-Atlantique (44), Isère (38), Bas-Rhin (67) sur OFGL (n communes), DECP (marchés avec lieuExecution code département), portails open data locaux.
- Résultat : (en cours)


## [12:28] Pass 4 — choix du département : Loire-Atlantique (44)

- Constat : Isère 512 communes, Bas-Rhin 514, Loire-Atlantique **207** ; portail Nantes Métropole très fourni (marchés, BP article, subventions).
- Challenge : « Un département moyen avec open data local riche vaut mieux qu'un gros département pauvre en portail. »
- Digue déclenchée par : Nantes publie BP par article M14 + marchés 2022-2025 ; OFGL/CIC couvrent les 207 communes.
- Action : dump intégral OFGL 2024 + CIC 2025 pour le 44 ; DECP mensuel filtré 44 ; exports Nantes.
- Résultat : `data/departements/44/` — 207/207 communes ; personnel OFGL 44 = **0,969 Md€** ; Nantes personnel 234,8 M€.

## [12:35] Pass 4 — DECP mensuel trop mince pour le 44

- Constat : seulement **75 marchés** avec lieuExecution=44 dans decp-2026-12.json.
- Challenge : « Ce n'est pas un deep-dive marchés départemental. »
- Digue déclenchée par : 75 << activité réelle ; single-bid 14,9 % sur ce mini-échantillon (non généralisable).
- Action : basculer sur les jeux Nantes Métropole 2022-2025 (**1 690 marchés** ville) + garder DECP 44 comme contrôle national.
- Résultat : `nantes_analyse.json` — procédure adaptée dominante ; **191** marchés « forme Unitaire » mais montants en **tranches**, jamais €/article.

## [12:40] Pass 4 — où sont les mandats / prix unitaires ?

- Constat : recherches data.gouv « mandats de paiement », « grand livre », « factures payées », « prix unitaire » → **0 jeu communal pertinent**.
- Challenge : « Sans mandats, la chaise à 650 € reste indémontrable en open data. »
- Digue déclenchée par : BP Nantes article **21841 « Matériel de bureau et mobilier scolaire » = 898 000 €** (2022) — agrégat, pas un prix de chaise ; marché BUROMAT « mobilier parties communes » en tranche 90–215 k€.
- Action : lire la doctrine CADA sur les prix unitaires (avis UGAP 20231923 / conseil 20221455).
- Résultat : **les bordereaux de prix unitaires ne sont en principe pas communicables aux tiers** (secret des affaires). Factures/bons de commande seulement après **occultation des prix unitaires**. Digue juridique, pas seulement technique.

## [12:45] Pass 4 — CADA / Chorus

- Constat : avis CADA **201803461** (18/04/2019) sur dump Chorus 2012-2017.
- Challenge : « Peut-on forcer l'ouverture de Chorus Pro via CADA ? »
- Digue déclenchée par : avis **défavorable** — 10 M paiements/an, milliers de tables, charge disproportionnée, mélange de secrets protégés.
- Action : rédiger `docs/cada-chorus-et-prix-unitaires.md` (modèles de demande ciblée vs dump massif).
- Résultat : dump brut = refus probable ; demande ciblée (un marché, une facture) = possible avec occultations.

## [12:50] Pass 4 — UGAP / OECP toujours KO en fetch

- Constat : UGAP TLS eof ; OECP 403 ; aucun jeu OECP sur data.gouv.
- Challenge : « Contourner sans violer les règles. »
- Digue déclenchée par : CADA 20231923 porte sur l'UGAP (bons de commande / livrables conseil) — pas le catalogue prix.
- Action : documenter KO ; garder AN QE 11531 comme seule comparaison de panier sourcée ; connecteurs restent KO avec note CADA.
- Résultat : pas de déblocage technique ; déblocage juridique partiel via CADA au cas par cas.


## [13:00] Pass 4 — summary 44 figé, connector live OK

**Décision prise :** `data/departements/44/summary.json` + connector `loire_atlantique` (live check OFGL 207 + Nantes marchés 2025 count).
**Pourquoi pas l’inverse :** Ne pas re-télécharger 207 communes à chaque CLI ; le dump lourd est déjà versionné en JSON/CSV ; le connector vérifie la fraîcheur.
**Preuve / source :** Connector OK records=207 ; summary personnel 0,969 Md€, p50 431 €/hab, p90 801 €/hab.
**Risque restant :** DECP mensuel national trop mince (75) — s’appuyer sur Nantes 1690 pour concentration.

## [13:05] Pass 4 — UGAP TLS / OECP 403 toujours KO

**Décision prise :** Documenter KO + doctrine CADA (prix unitaires non communicables) ; pas de workaround cookie/scraping invasif.
**Pourquoi pas l’inverse :** Contourner TLS/403 via browser session cookies = hors règles ; AN QE 11531 déjà cité pour panier UGAP -29%.
**Preuve / source :** connectors ugap/oecp rejoués KO ; docs/cada-chorus-et-prix-unitaires.md.
**Risque restant :** Prix unitaires catalogues centraux restent opaques sans publication volontaire.

## [13:10] Pass 4 — chercher mandats / grand livre publiés

**Décision prise :** Sonde data.gouv + portails métropoles (Nantes, Lyon, Bordeaux, Strasbourg, Grenoble) pour « mandat » « grand livre » « facture » « prix unitaire ».
**Pourquoi pas l’inverse :** Ne pas inventer d’exemples ; si vide, documenter le vide comme digue.
**Preuve / source :** (à remplir après sonde)
**Risque restant :** Même si un PDF de mandat sort, le prix unitaire peut être occulté.


## [13:25] Pass 4 — open data mandats / prix unitaires = vide

**Décision prise :** Documenter l'absence : 0 hit data.gouv sur mandats/factures/BPU ; portails métropoles = marchés + BP seulement. Enrichir docs/cada avec avis 20226583 (mandats piece-à-piece), 202400320, 20237174.
**Pourquoi pas l'inverse :** Inventer un « exemple de chaise à 650 € » sans source violerait la règle chiffre-sans-source.
**Preuve / source :** data/departements/44/mandats_prix_unitaires_probe*.json ; cada explore links.
**Risque restant :** Une commune isolée peut publier un PDF hors portail open data — hors radar API.

## [13:35] Pass 4 — index : onglet Loire-Atlantique

**Décision prise :** Nouvel onglet `dept44` dans index.html + bloc `departement_44` dans vue-ensemble.json (OFGL 207, top communes, formes de prix Nantes, article BP 21841 = 898 k€).
**Pourquoi pas l'inverse :** Ne pas noyer le tab Communes France entière ; deep-dive séparé = lisible.
**Preuve / source :** index.html tab-dept44 ; data/departements/44/summary.json.
**Risque restant :** DECP mensuel 75 marchés — KPI single-bid départemental fragile ; affiché avec caveat.

## [13:40] Pass 4 — UGAP/OECP : pas de contournement invasif

**Décision prise :** Laisser KO ; noter CADA occultation prix unitaires ; pas de cookies/session browser pour forcer le catalogue.
**Pourquoi pas l'inverse :** Workaround TLS via session authentifiée = hors règles safety.
**Preuve / source :** connectors rejoués KO 3 déc. 2026 06:29 America/Bogota.
**Risque restant :** Un miroir PDF OECP sur data.gouv pourrait apparaître plus tard — à re-sonder.


## [14:00] Pass 4 — bug JS slice Python dans index

**Décision prise :** Remplacer `(m.objet||'')[:80]` (syntaxe Python) par `.slice(0,80)` ; tous les onglets étaient vides.
**Pourquoi pas l'inverse :** Laisser le syntax error aurait cassé Budget/Communes/Marchés aussi.
**Preuve / source :** `node --check` Unexpected token ':' ; screenshots post-fix distincts (md5 différents).
**Risque restant :** Autres fragments générés par Python dans le HTML à auditer.

## [14:10] Pass 4 — SIRENE enrichissement partiel (429)

**Décision prise :** Enrichir top acheteurs/titulaires DECP 44 + 5 titulaires mobilier Nantes via recherche-entreprises ; accepter quelques 429.
**Pourquoi pas l'inverse :** Ne pas marteler l'API ; pacing 1,1s déjà en place.
**Preuve / source :** data/departements/44/decp_sirene_enrich.json ; Guémené-Penfao, Eiffage, SPORTEST, BOREAM…
**Risque restant :** Échantillon DECP mensuel 75 marchés ≠ exhaustif département.

## [14:20] Pass 4 — clôture boucle (commit local)

**Décision prise :** Commit local sans push ; screenshots dans screenshots/ ; rapport FR au parent.
**Pourquoi pas l'inverse :** Consignes : jamais push / jamais public.
**Preuve / source :** git status + log local.
**Risque restant :** Canvas cloud non re-sync dans cette boucle (index local prioritaire).


## [14:35] Pass 4 — « forme Unitaire » ≠ prix unitaire publié

**Décision prise :** Noter qu'un marché Nantes 2024 « Unitaire » (ex. square des Lauriers, 428 208 €) donne le **montant total**, pas le €/m² ou €/banc.
**Pourquoi pas l'inverse :** Confondre forme de prix contractuelle et open data ligne à ligne induirait en erreur sur la « chaise à 650 € ».
**Preuve / source :** API Nantes `forme_du_prix=Unitaire`, `montant_eur=428208.28` ; data.gouv BPU/DCE = 0 hit.
**Risque restant :** Profils acheteurs (AWS, Megalis) peuvent héberger des DCE PDF avec BPU — hors open data indexé, à sonder manuellement plus tard.

## [14:40] Pass 4 — Isère/Bas-Rhin ont plus de communes OFGL, 44 a le meilleur portail marchés

**Décision prise :** Maintenir 44 malgré 207 communes vs 512/514 : Nantes open data marchés 1690 + BP articles compensent.
**Pourquoi pas l'inverse :** Un dump OFGL 38/67 sans marchés locaux riches n'aurait pas servi l'objectif prix/concentration.
**Preuve / source :** OFGL count live ; connector nantes_marches OK 1690.
**Risque restant :** Refaire 38 ou 67 en Pass 5 si besoin de volume communal.


## [14:55] Pass 4 — concentration Nantes : plafonds DSP vs dépensé

**Décision prise :** Séparer marchés ≥ 50 M€ (DSP chaleur CLEA 200 M€, périscolaire Léo Lagrange 90 M€, Acca 97 M€) ; HHI hors géants 0,013 ; top 5 = 17,2 % des montants.
**Pourquoi pas l'inverse :** Sommer les plafonds d'accords-cadres/DSP comme du « cash sorti » surestime massivement.
**Preuve / source :** data/departements/44/nantes_concentration.json ; onglet Loire-Atlantique.
**Risque restant :** Même hors géants, montant notifié ≠ facturé Chorus.

## [15:05] Pass 4 — Mégalis Bretagne comme connecteur annexe

**Décision prise :** Connector `megalis` (meta data.gouv OK) ; DECP 2024 = 8726 marchés, single-bid ~calculé ; dept 44 seulement 31 lignes (hors cœur de cible).
**Pourquoi pas l'inverse :** Ne pas remplacer Nantes par Mégalis pour le 44 ; Mégalis sert de référence Bretagne / single-bid.
**Preuve / source :** data/departements/44/megalis_compare.json ; data/raw/megalis_sample/.
**Risque restant :** API opendata.megalis TLS EOF (comme UGAP) — s'appuyer sur static.data.gouv.fr.

## [15:10] Pass 4 — OECP PDF toujours derrière 403

**Décision prise :** Documenter chiffre secondaire DGCCRF (marchés publics 2023 > 170 Md€, recensement OECP/DAJ oct. 2024) comme *partiel* ; pas de PDF récupéré (403).
**Pourquoi pas l'inverse :** Inventer le détail OECP sans PDF.
**Preuve / source :** https://www.economie.gouv.fr/dgccrf/... commande publique (mention 170 Md€) ; portail DAJ 403.
**Risque restant :** Téléchargement manuel utilisateur possible hors box.


## [15:25] Pass 4 — Bordeaux single-bid 34,7 % vs Mégalis 17 % vs DECP 44 ~15 %

**Décision prise :** Garder les trois chiffres avec caveat échantillon/portal ; ne pas fusionner en un « taux France ».
**Pourquoi pas l'inverse :** Un seul KPI national tromperait (méthodes et champs `offresRecues` hétérogènes).
**Preuve / source :** data/departements/44/bordeaux_compare.json (2150 marchés) ; megalis_compare.json.
**Risque restant :** Montants Bordeaux incluent des plafonds absurdes (ex. 1000 M€) — même piège DSP/accord-cadre.

## [15:30] Pass 4 — CIC 2025 vs OFGL 2024 (44)

**Décision prise :** Afficher les deux : CIC personnel ~0,983 Md€ (2025, K€→Md€) vs OFGL 0,969 Md€ (2024). Écart attendu (année + méthodologie).
**Pourquoi pas l'inverse :** Forcer une « vérité unique » sans doc méthodologique.
**Preuve / source :** summary.json cic_2025 vs ofgl_2024.
**Risque restant :** fperso CIC = €/hab strate ; mperso = médiane strate — ne pas confondre avec total communal.

## [15:35] Pass 4 — art. 37 Loire-Atlantique non trouvé en open data

**Décision prise :** Noter l'absence de jeu open data « 10 plus hautes rémunérations » Nantes/SN ; pages site institutionnel à sonder manuellement (TLS/404 sur essais auto).
**Pourquoi pas l'inverse :** Reprendre des chiffres Rouen/MESR déjà au catalogue sans les attribuer au 44.
**Preuve / source :** sondes data.nantesmetropole + URLs transparence.
**Risque restant :** PDF scanné hors API possible sur intranet/site.


## [06:41] Pass 5 — reprise boucle 2h (art.37, CRC, 2e département)

**Décision prise :** Enchaîner Pass 5 sans push : (1) inventaire art.37 national, (2) rapports CRC/CdC sur achats surévalués, (3) 2e département contraste, (4) miroirs UGAP/OECP, (5) dépenses ligne à ligne si trouvées.
**Pourquoi pas l'inverse :** Pass 4 44 est solide ; le temps restant doit élargir salaires + contrôle + contraste rural/urbain.
**Preuve / source :** consignes t155u suite.
**Risque restant :** art.37 dispersé (sites mairie, PDF scannés) — data.gouv ne couvre qu'une fraction.


## [06:45] Pass 5 — art.37 : 11 jeux data.gouv, 25 employeurs normalisés

**Décision prise :** Consolider `data/salaires/art37_latest.json` (MEF, Paris, Hérault, PdL, opérateurs PAP, Rouen, MESR…). HDF/Anglet 403 au téléchargement.
**Pourquoi pas l'inverse :** Ne pas scraper des PDF scannés hors licence claire ; data.gouv CSV d'abord.
**Preuve / source :** art37_inventory.json + art37_latest.json (top MEF ~2,5 M€ cumul 10 plus hautes).
**Risque restant :** Couverture << toutes les collectivités >80k hab. (obligation art.37) — inventaire open data partiel.

## [06:45] Pass 5 — Creuse (23) contraste rural

**Décision prise :** OFGL 2024 complet 255 communes ; personnel 0,057 Md€ vs 0,969 Md€ en 44 ; p50 365 €/hab vs 431.
**Pourquoi pas l'inverse :** Bas-Rhin plus peuplé mais Creuse illustre le « désert marchés open data » (0 jeu data.gouv).
**Preuve / source :** data/departements/23/summary.json.
**Risque restant :** Sans portail marchés local, concentration titulaires 23 impossible hors DECP national.

## [06:45] Pass 5 — CRC : 4 PDF lus, pas de « chaise 650 € »

**Décision prise :** Documenter Roanne / CHU Rouen / Saint-Denis / Saint-Martin-d'Uriage avec citations ; refuser le « 90 % hors bordereau » non retrouvé verbatim.
**Pourquoi pas l'inverse :** Inventer un surcoût unitaire contredit la règle chiffre-sans-source.
**Preuve / source :** data/crc/rapports_achats.json ; URLs ccomptes.fr.
**Risque restant :** TLS ccomptes KO en curl box — fetch outil OK ; pas de copie PDF binaire locale.

## [06:45] Pass 5 — open spending ligne à ligne toujours vide

**Décision prise :** Confirmer 0 hit data.gouv (mandats csv, openfiscaldata, factures fournisseurs). Digue renforcée.
**Pourquoi pas l'inverse :** Ingest fantôme.
**Preuve / source :** sondes Pass 5.
**Risque restant :** PDF de grand livre isolé hors portail.


## [06:46] Pass 5 — Wayback UGAP OK, OECP toujours KO

**Décision prise :** Snapshot UGAP archive.org 2026-10-21 récupéré (HTML) ; pas de catalogue prix dans la page d'accueil archivée. OECP wayback TLS EOF.
**Pourquoi pas l'inverse :** Contourner TLS live UGAP via cookies = interdit ; mirror HTML sans prix unitaires n'ajoute pas la « chaise 650 € ».
**Preuve / source :** data/raw/wayback/ugap_snapshot.html ; fetch_results.json.
**Risque restant :** Snapshots catalogue plus profonds peut-être sur CDX — à tenter Pass 6 si besoin.


## [06:47] Pass 6 — SS/hôpital, opérateurs, niches, simulateur

**Décision prise :** Utiliser le temps restant (~07:23 Bogotá) sur les trous produit : PLFSS/ATIH/CNAM, opérateurs État, dépenses fiscales post-2023, stub simulateur cotisant→dépenses, +1 CRC/+1 art.37 si facile.
**Pourquoi pas l'inverse :** Deep-dives 44/23 et art.37/CRC déjà solides ; la vision « où va mon argent » manque SS + fiscal + simulateur.
**Preuve / source :** brief Pass 6.
**Risque restant :** PLFSS/jaunes souvent PDF lourds ; viser CSV/open data téléchargeables.


## [06:50] Pass 6 — SS/hôpital branchée (DREES + ONDAM)

**Décision prise :** Connector `protection_sociale` + `data/sante/vue_sante.json` : prestations 2024 **933 Md€**, Santé **339**, Vieillesse **427** ; ONDAM 2026 rectifié **273,3 Md€** (PLFSS 2027). Open Damir = meta only (fichiers mensuels trop lourds).
**Pourquoi pas l'inverse :** Damir brut saturait le dépôt sans valeur UI immédiate.
**Preuve / source :** DREES CSV ; AN PRJLANR5L17B3211.pdf art.2.
**Risque restant :** ATIH scan-santé non connecté (temps) ; Damir à échantillonner en Pass 7.

## [06:50] Pass 6 — niches fiscales : trou PLF 2023 comblé via Budget vert 2026

**Décision prise :** Total DF **88,2 Md€** PLF 2026 (483 dispositifs) ; top CIR 8,04 / emploi domicile 7,21 / abattement pensions 4,67. CSV VM 2024 colonnes cassées → non utilisé pour totaux.
**Pourquoi pas l'inverse :** Rester bloqué sur PLF 2023 alors qu'un CSV 2026 exploitable existe.
**Preuve / source :** data/fiscal/depenses_fiscales_plf2026.json ; connector `depenses_fiscales`.
**Risque restant :** Prévisions « nc » / « ε » exclus des sommes.

## [06:50] Pass 6 — opérateurs État + simulateur stub

**Décision prise :** 431 opérateurs (liste 2026) ; top CSV PAP 2027 : Universités 13,2 Md€, ASP 6,3, CNRS 3,2, France Travail 3,2. Simulateur IR/CSG/TVA → répartition illustrative (disclaimer rouge).
**Pourquoi pas l'inverse :** Simulateur sans disclaimer = faux avis d'imposition.
**Preuve / source :** data/operateurs/vue_operateurs.json ; onglet Simulateur.
**Risque restant :** Agrégation « Universités et assimilés » = catégorie, pas un SIREN unique.

## [06:50] Pass 6 — art.37 +1 Grenoble Métropole

**Décision prise :** Ajouter Grenoble-Alpes Métropole 2024 = **1,043 M€** (somme 10). Intérieur CSV illisible (header pivot).
**Pourquoi pas l'inverse :** Forcer un parse Intérieur sans schéma clair.
**Preuve / source :** art37_latest.json (26 employeurs).
**Risque restant :** Couverture art.37 toujours partielle vs obligation légale.


## [06:51] Pass 6 — ATIH MCO = activité, pas dépense

**Décision prise :** Ingérer ATIH MCO hospitalisations (51k lignes) pour séjours/journées ; documenter explicitement l'absence d'euros open data (PMSI détaillé = habilitation).
**Pourquoi pas l'inverse :** Afficher des « dépenses hospitalières ATIH » inventées à partir de séjours.
**Preuve / source :** data/sante/atih_mco_hospitalisations.csv ; scansante/opendata.
**Risque restant :** Tarifs GHS ATIH téléchargeables séparément — croisement séjour×tarif = Pass 7.


## [06:52] Pass 6 — Ameli/ATIH bornés, fenêtre 2h quasi bouclée

**Décision prise :** ATIH MCO national 2025 = **21,2 M séjours** / 74,5 M journées (filtre Tous×5). Connector `ameli` = meta Damir. Medic'AM listé, dump lourd non ingéré.
**Pourquoi pas l'inverse :** Avaler Damir/Medic mensuels (Go) sans pipeline d'agrégat = bruit.
**Preuve / source :** vue_sante.atih_mco ; connectors/ameli.py.
**Risque restant :** ~30 min restent avant 07:23 Bogotá — trous ATIH€ (tarifs GHS×séjours) et Damir échantillon mensuel reportés.


## [06:52] Pass 6 — clôture pratique (~1h30 / 2h visés)

**Décision prise :** Arrêter l'extension lourde (Damir mensuel, croisement GHS×séjours) ; livrer le rapport Pass 6. Fenêtre idéale 07:23 Bogotá non totalement consommée (~30 min) mais livrables prioritaires couverts.
**Pourquoi pas l'inverse :** Forcer un joint tarifs×PMSI approximatif sans méthodo = faux chiffres hospitaliers €.
**Preuve / source :** commits 8a256c2…8548467 ; sources 113 ; digues 47+.
**Risque restant :** Pass 7 = échantillon Damir 1 mois + tarifs GHS ATIH + art.37 ministères (MEN/Intérieur).


## [06:53] Pass 6 fin — 30 min finales (07:23 Bogotá)

**Décision prise :** Priorité exclusive : (1) miroirs ATIH/GHS €, (2) paire narrative Nantes vs commune Creuse OFGL, (3) `docs/feuille-de-route-restante.md`, QA HTML, commit, rapport clôture 2h.
**Pourquoi pas l'inverse :** Pas de nouveau département ni Damir Go.
**Preuve / source :** brief final Nathan.
**Risque restant :** Tarifs GHS souvent derrière 403 ATIH.


## [06:55] Clôture 2h — GHS € + contraste + feuille de route

**Décision prise :** (1) Miroir ATIH campagne (pas logiciels.atih) → zip GHS 2025/2026 OK, extract `GHS-PRI`. (2) Paire Nantes/Noth OFGL dans HTML. (3) `docs/feuille-de-route-restante.md` béton/CADA/backend. Pas de push.
**Pourquoi pas l'inverse :** Jointure séjour×tarif = méthodo backend ; Damir trop lourd pour 30 min.
**Preuve / source :** curl 200 sur URLs campagne ; médiane 2026 3109,78 € ; ratio pop Nantes/Noth ×655.
**Risque restant :** Masse hospitalière € non dérivée ; templates `tools/index.template.*` désynchronisés de `index.html`.


## [08:15] Nathan voix — APD exhaustive + React Simple/Détaillé

**Décision prise :** (1) Enrichir APD tous receveurs OCDE + notes Ukraine mil/civ/UE + Maghreb/Afrique + Israel/Palestine (sans inventer). (2) App React+Vite+Recharts sous `app/` avec modes Simple | Détaillé. (3) Commits atomiques locaux, aucun push (Nathan créera le remote BonelliNathan plus tard).
**Pourquoi pas l'inverse :** HTML statique insuffisant pour drill-down ; CloudAgent écarté car Nathan a exigé « créer en local » + commits atomiques.
**Preuve / source :** DAC2A ISR → 404 NoRecordsFound ; PSE présent ; Ukraine APD DAC2A + chiffrespublics Ukraine CSV.
**Risque restant :** Aide militaire hors APD (OCDE) ≠ même unité que DAC2A USD.


## [08:17] Livraison app React APD + Israel/Palestine documenté

**Décision prise :** Vite+React+TS+Recharts ; modes Simple/Détaillé ; 142 pays ; Israel = absence vérifiée ; PSE + Ukraine mil/civ/UE documentés sans invention.
**Pourquoi pas l'inverse :** Nivo/Visx écartés — Recharts plus léger à brancher pour barres drill-down.
**Preuve / source :** `npm run build` OK ; SDMX ISR 404 ; `data/aide-guerre-et-geopolitique.json`.
**Risque restant :** Barres Ukraine Md€×1000 = astuce visuelle (disclaimer) ; pas encore le reste du budget État dans React.


## [08:25] Lien public mobile — tunnels bloqués par l'egress de la box

**Décision prise :** App rendue responsive (tap=explication, 2e tap=zoom) ; tentative tunnels gratuits sans compte.
**Pourquoi pas l'inverse :** Pas de compte surge/Netlify créé au nom de Nathan sans son OK ; pas de contournement de la politique réseau.
**Preuve :** cloudflared (QUIC timeout puis http2 TLS EOF, edge résolu en 198.18.0.1) → 530 ; localtunnel enregistre l'URL mais renvoie 502/503 ; ssh localhost.run/pinggy → connexion fermée. Aucune URL publique valide.
**Risque restant :** Nathan ne peut pas ouvrir l'app depuis son mobile tant qu'un hébergement gratuit avec son compte (ou un tunnel depuis son PC) n'est pas mis en place.


## [09:23–09:45] Boucle 3 — connecteurs réparés, DECP agrégé, APD multilatéral

**Question qui m'a fait creuser : « UGAP bloqué en TLS et OECP en 403 — que reste-t-il d'ouvert sur la commande publique ? »**
**Décision prise :** repli open data au lieu de contournement : UGAP → marchés où l'UGAP est *acheteur* (DECP, SIREN 776056467) ; OECP → PLACE (marchés de l'État 2013–2017). Aucun contournement TLS/403.
**Pourquoi pas l'inverse :** forcer TLS ou usurper un navigateur = contournement interdit ; abandonner = perdre toute vue sur l'UGAP.
**Preuve :** `python3 -m connectors ugap` OK (1 658 marchés, 476 en 2024 pour 24,45 Md€ déclarés = plafonds d'accords-cadres) ; `oecp` OK (53 603 marchés).
**Risque restant :** pas de prix catalogue UGAP ; PLACE s'arrête en 2017 ; champ PME vide après 2014 (None, pas 0 %).

**Question : « les fichiers DECP mensuels (200 Mo) sont-ils la seule voie pour le taux d'offre unique par acheteur ? »**
**Décision prise :** connecteur `decp_ods` — agrégations côté serveur Opendatasoft (data.economie.gouv.fr) sur ~750 000 marchés.
**Pourquoi pas l'inverse :** télécharger chaque mois = lent, fragile, peu incrémental.
**Preuve :** 2025 → 257 683 marchés, offre unique 24,6 % (offres connues), 1 042 acheteurs ≥ 50 marchés ; Réseau des acheteurs hospitaliers 72,4 % (2 266), Marseille 70,3 % (2 163), Paris 26,9 % (2 353).
**Risque restant :** `montant` = valeur déclarée (accords-cadres) → ne pas sommer comme dépense ; 'MQ NC' exclu du dénominateur ; un taux élevé n'est pas une preuve de fraude (voir pistes : procédures/CPV).

**Question : « salaires publics par commune : qu'existe-t-il d'ouvert ? »**
**Décision prise :** masse salariale OFGL (frais de personnel) pour les 34 932 communes, pas de salaires individuels (n'existent pas en open data).
**Preuve :** 45,33 Md€ ; médiane €/hab 193 (<500 hab) → 868 (≥50 000) ; cohérent Creuse 365 / 44 431.
**Risque restant :** agrégat communal consolidé, ≠ rémunération individuelle ni agents de l'État sur la commune.

**Question : « Israël reçoit-il de l'APD française ? »**
**Décision prise :** vérifier sur 2015–2024 avec le connecteur `oecd_apd` (146 pays, mesures net/brut/dons/prêts/humanitaire/multilatéral).
**Preuve :** 0 ligne ISR ; PSE 42,8 (2015) → 75,2 M USD (2024) ; UNRWA 55 (2023) / 36 (2024) M USD ; CE 3 535 M USD (2024), FED 287.
**Risque restant :** absence d'APD ≠ absence de flux (armement, coopération militaire, UE non ventilée) — non chiffrés.

**Question : « où trouver un prix unitaire public ? »**
**Décision prise :** base publique des médicaments (13 709 présentations avec prix, médiane 8,76 €, 55 > 10 000 €) + constat DECP : 46,4 % des marchés 2025 sont à prix « Unitaire » sans prix publiés.
**Risque restant :** prix de remboursement ≠ prix d'achat hospitalier ; autres prix unitaires → CADA.

**Question : « la facilité européenne pour la paix (FEP) : combien paie la France et est-ce de l'Ukraine ? »**
**Décision prise :** lire la note du Sénat PLF 2026 (PDF primaire parlementaire) plutôt qu'une synthèse web.
**Preuve :** pdftotext → « 104,1 millions d'euros » (programme 105, stable 2025/2026) ; volet non létal ; létal porté par le ministère des Armées ; plafond FEP 5,7 → 17 Md€.

## [09:50–10:00] Boucle 3b — Ukraine via l'UE, correction France↔UE, séries APD, offre unique

**Question : « combien de la contribution française au budget UE part vers l'Ukraine ? »**
**Décision prise :** lire les PDF officiels (Jaune PLF 2027, Sénat n°736 et n°12) plutôt que des synthèses web ; séparer coûts budgétaires, garanties (risque) et prêts ; ne rien additionner.
**Pourquoi pas l'inverse :** appliquer 17 % au PSR-UE total serait une invention : aucun document ne ventile le PSR par destination (amendement d'appel Sénat I-2982).
**Preuve :** Facilité Ukraine dons 2,9 Md€ (1,1 Md€ déjà constatés fin 2025) ; intérêts AMF+ 97,1 M€ (2024) / 93,1 M€ (2025) ; garantie AMF exceptionnelle 638,7 M€ effectifs (plafond légal 1 006 M€) ; exposition maximale 8,7 Md€ (clé 17 %) ; FEP MEAE 104,1 M€ ; ERA = pas de dépense directe. Fichier `data/international/ukraine_via_ue.json`.
**Risque restant :** part Armées de la FEP non publiée ; quote-part du prêt de 90 Md€ = estimation d'un site tiers (étiquetée comme telle).

**Question : « mes chiffres France↔UE 2024 (source secondaire) sont-ils bons ? »**
**Décision prise :** relire le tableau d'exécution du Jaune PLF 2027 et corriger.
**Preuve :** PSR 2024 = 22 276 M€ (TVA 4 357 + RNB 16 312 + plastique 1 607) ; 2025 = 22 962 M€ ; LFI 2026 28 440 ; PLF 2027 30 906 ; solde net 2025 −9,5 Md€ (comptable) / −6,4 (Commission). Mon détail 2024 (RNB 16,6 / TVA 4,3 / douane 1,9 / plastique 1,5) était légèrement faux ; solde 2024 corrigé −7,9 → −7,8 (déduit : −9,5 + 1,7).
**Risque restant :** la Cour des comptes (PSR 2025) lue seulement par extrait (TLS EOF sur le PDF) ; fichier Commission en 429.

**Question : « série APD Maghreb/Afrique 2015–2024 ? »**
**Décision prise :** calcul local sur DAC2A (déjà extrait), identité net = dons + prêts + remboursements (négatifs) vérifiée.
**Preuve :** Maghreb 310 → 530 M USD, cumul net 4,6 Md ; Afrique (agrégat F) 2,13 → 3,34 Md, pic 2020 (4,27 Md), cumul 31,6 Md. `data/international/apd_series_maghreb_afrique.*`.
**Risque restant :** USD courants ; l'agrégat F > somme des 41 pays (non ventilé + régional).

**Question : « pourquoi des acheteurs ont ≥ 50 % d'offre unique ? »**
**Décision prise :** décomposer par procédure, CPV et plateforme (connecteur `decp_pourquoi_unique`).
**Preuve :** national 24,6 % (20,5 % hors procédure sans concurrence, qui fait 89,5 %) ; seulement 5 des 40 acheteurs à fort taux sont expliqués par cette procédure ; hypothèse « accords-cadres multi-titulaires comptés plusieurs fois » testée et écartée (24,58 → 24,48 %) ; 32,6 % d'offres manquantes côté DGFiP.
**Risque restant :** le motif réel n'est pas dans DECP (CADA / rapports de présentation).

## [10:00–10:35] Boucle 4 — limites d'API, TED/Wayback/SIRENE bulk, Marseille et Resah

**Question : « comment aller plus loin que les limites des API sans contourner de protection ? » (priorité Nathan t159u/t160u)**
**Décision prise :** hiérarchie bulk > agrégat serveur > incrémental > archives > clé gratuite (action Nathan) > CADA > scraping encadré ; limiteur par hôte (`connectors/ratelimit.py`, `limits.json`) ; `ods_fetch_all` (export au-delà de 1 000 lignes) ; `sirene_bulk` (Parquet) ; `wayback_get` ; `ted_offres`.
**Pourquoi pas l'inverse :** economie.gouv.fr est derrière un défi Cloudflare et l'OCDE a un défi anti-bot : on n'insiste pas, on passe par l'archive / on reste ≤ 60 appels/h.
**Preuve :** ODS 2 353 lignes en 2,5 s/2 appels vs 24,8 s/~24 ; 1 021 SIREN en 0,6 s ; OECP recensement 2022 (160,3 Md€) via archive ; TED : 32 783 avis FR 2025 lus. `docs/api-limites-et-exploitation.md`.
**Risque restant :** clé INSEE et profils acheteurs = décisions de Nathan ; PDF OECP 2023 non archivé ; TED : 51 % des avis seulement ont le nombre d'offres.

**Question : « Marseille 70 % et Resah 72 % d'offre unique : réel ou artefact ? »**
**Décision prise :** indicateur robuste (≥ 40 k€, hors sans-concurrence, hors subséquents) + recoupement TED + avis BOAMP.
**Preuve :** Marseille 70,3 → 19,9 % (≈ national 19,7 %) : micro-achats des mairies de secteur (médiane 1 208 €, 973 titulaires) ; Resah 72,4 % DECP vs 32,6 % TED ; avis BOAMP de l'accord-cadre APOLLO : 2 offres reçues alors que les lignes DECP des subséquents disent 1. `docs/offre-unique-marseille-resah.md`.
**Risque restant :** Resah reste à 64 % en robuste (lignes non étiquetées « subséquent ») ; Versailles/Petit-Bourg 100 % = probable valeur par défaut, non démontré ; motifs réels : CADA.

## [10:35–11:00] Boucle 5 — Resah par idaccordcadre, BOAMP, pilote de prix unitaires

**Question : « le 72 % de Resah est-il un artefact des marchés subséquents ? »**
**Décision prise :** rapprochement ligne à ligne par `idaccordcadre` ; indicateur robuste B (hors lignes avec `idaccordcadre`, centrales d'achat marquées et exclues du classement).
**Preuve :** Resah 2025 : 96,6 % d'offre unique avec `idaccordcadre` (1 316/1 362) contre 36,0 % sans (325/904) ; 32,7 % en variante B contre 32,6 % dans TED (46 avis). National 19,7 % → 18,8 %.
**Risque restant :** un subséquent à offre unique peut refléter un vrai manque de concurrence dans l'accord-cadre ; seuls 7 accords-cadres sur 128 sont retrouvés comme lignes DECP.

**Question : « que dit BOAMP sous les seuils européens ? »**
**Décision prise :** connecteur `boamp_offres` (un `/exports`), MAPA structuré + FNS en texte libre.
**Preuve :** 9 391 avis 2025, 33 % avec nombre d'offres, offre unique 16,8 % (6 064 lots) ; motifs d'attribution directe cités dans une cinquantaine d'avis seulement.
**Risque restant :** FNS = regex sur texte libre ; procédure non renseignée ; couverture partielle.

**Question : « des prix unitaires hors médicaments sont-ils accessibles proprement ? »**
**Décision prise :** scraping encadré (dernier recours) de délibérations publiques annexant le BPU révisé, pas de DCE (BPU vides).
**Preuve :** Vélizy : chaise 24,50 → 31,52 € HT (+28,66 % en trois ans), tests de cohérence ; Niort : aucun prix unitaire ; Montélimar : extrait non vérifié, écarté.
**Risque restant :** une commune, un titulaire, prix de bordereau (pas prix payés) ; comparatif multi-acheteurs = CADA.

## [10:40–11:00] Boucle 6 — extension du pilote de prix unitaires et comparatif mobilier

**Question : « 5 à 10 autres acheteurs publient-ils des prix unitaires de chaises, tables, bureaux ? »**
**Décision prise :** recherche web ciblée, lecture des seuls PDF des collectivités elles-mêmes ; arrêt sur les agrégateurs aux CGU illisibles (Pappers : 403) et sur les hôtes inaccessibles (Mégalis : TLS EOF depuis la box → lecture manuelle par l'outil de lecture web, marquée « non automatisée »).
**Preuve :** 13 acheteurs examinés, **2** avec prix unitaires (Vélizy BPU 2021-2024 ; Saint-Carreuc chaise maternelle 60,83 € HT retenue vs 57,45 € HT non retenue), 1 panier sans prix unitaire (Luitré-Dompierre, 4 devis de 5 251,80 à 8 274,30 € HT, écart 58 %), les autres sans prix. `docs/prix-unitaires-pilote.md`.
**Risque restant :** échantillon minuscule ; bordereau ≠ prix payé ; devis ponctuel ≠ accord-cadre ; aucun couple réellement comparable → pas de classement, signalé dans les données et dans l'app.

**Question : « comparatif chaise / table / bureau entre acheteurs ? »**
**Décision prise :** HT en référence, TTC calculé à 20 % et marqué, année conservée sans indexation, drapeaux de non-comparabilité sur chaque ligne.
**Preuve :** 26 lignes (chaise 10, table 13, bureau 3), 6 tests de cohérence (TTC, chaîne d'avenants +28,66 %, panier).
**Risque restant :** lecture visuelle d'un seul document par acheteur ; la doctrine CADA (BPU non communicable) explique la rareté → modèle de demande ciblée dans `docs/cada-chorus-et-prix-unitaires.md` (non envoyé).
