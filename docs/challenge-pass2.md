# Pass 2 — avocat du diable (3 décembre 2026, Europe/Paris)

Pour chaque affirmation et chaque source de la passe 1 : est-ce exhaustif ? existe-t-il plus fin ? le chiffre est-il reproductible ? que dirait un journaliste hostile ou la Cour des comptes ?

## 1. « Les communes dépensent 85 Md€ de fonctionnement, dont 45 Md€ de personnel (2024) »

- Exhaustif ? OFGL couvre ~34 932 communes pour ces agrégats. Pas les budgets annexes isolés hors consolidation, ni le détail compte par compte (411, 60x…).
- Plus fin ? Oui : balances comptables DGFiP / comptes individuels (data.cquest.org) — mais le jeu data.gouv « comptes individuels » est **figé en 2018**. OFGL est plus à jour mais agrégé.
- Reproductible ? Oui : `python -m connectors ofgl --since 2024` → `data/communes/france_ofgl_2024.json`.
- Hostile : « Vous n'ouvrez pas ma commune de 800 habitants. » → vrai pour l'UI actuelle (échantillon 13 villes). L'API OFGL le permet pour toutes ; il manque un index SIREN/insee complet téléchargé (21 M lignes).
- Dig déclenché : écarter de 1 340 €/hab (Paris) vs 557 €/hab (Dijon) sur le personnel — expliquer avant d'accuser.

## 2. « 20,5 % des marchés n'ont qu'une offre ; 7,8 % sans publicité »

- Exhaustif ? Non : un **mois** de fichier consolidé (28 253 marchés), pas l'année ni le stock complet (1,9 M marchés selon Colmo).
- Biais : le mois de décembre 2026 mélange des notifications anciennes (id 2024S…) ; le nom du fichier ≠ année des marchés.
- Hostile : « Vous généralisez un mois. » → corriger en disant « dans cet échantillon mensuel ». Relancer sur `decp-2025.json` (700 Mo) en Pass 3 si le disque le permet, sinon documenter.
- Prix chaise : **impossible** avec DECP. FormePrix=Unitaire n'implique pas une ligne article.

## 3. « Une mairie paie 650 € une chaise à 70 € »

- Aucune source ouverte ne donne ce couple de prix sur le même article.
- Preuves disponibles : (a) allégation AN QE 12593 (~1 000 € vs 500 €, hôpital) — non auditée ; (b) réponse AN QE 11531 : UGAP −29 % sur panier bureau comparable ; coût procédure 6 800 € / 11 150 € (Ravignon) ; (c) Cour des comptes 2017 achats hospitaliers : écarts sur produits traceurs (gants, matelas 121–2 294 € selon qualité).
- Cadre factuel à afficher : normes pro, installation, allotissement, coût de procédure, centrale d'achat, pas « vol ».
- Dig : chercher mandats communaux publiés + page Rouen art. 37.

## 4. « On sait qui gagne les appels d'offres »

- DECP + SIRENE : oui pour SIRET/raison sociale/tranche d'effectifs, sur échantillon.
- RBE (bénéficiaires effectifs) : **fermé** / restreint INPI — le dire clairement.
- Concentration : top titulaires de l'échantillon = énergéticiens (EDF, ENGIE, TotalEnergies) — normal sur gros montants, pas sur le mobilier.
- Hostile : « Montrez les récidivistes par acheteur. » → calculé pour le 1er acheteur (top 5 = 42,7 % du montant). Généraliser en Pass 3.

## 5. Salaires et élus

- Point d'indice : 4,922783 € depuis 2023-07-01 — reproductible (CSV data.gouv).
- Grilles complètes par corps : pas d'API unique ; Légifrance + réutilisations (Juristique). SIASP Insee = distributions, pas individu.
- Art. 37 loi 2019-828 : publication **dispersée** sur les sites des collectivités > 80k hab. DGCL publie des listes de liens, pas un CSV national. Exemple Rouen 2025 : somme des 10 plus hautes = 869 596 € ; n°1 = 144 169 €.
- HATVP : 13 924 déclarations listées — **intérêts/patrimoine**, pas la fiche de paie.

## 6. Subventions associations

- Paris 2024 : 6 903 dossiers, **297,1 M€** votés (API Paris). OFGL « subventions aux personnes de droit privé » Paris = 309,9 M€ — ordres de grandeur cohérents, champs ≠.
- SCDL national : schéma existe ; jeux éparpillés commune par commune. Pas un entrepôt unique.

## Décisions Pass 3

1. Enrichir index.html : onglets Communes / Marchés / Salaires avec chiffres sourcés.
2. Documenter impossibles : prix unitaire chaise, RBE, Chorus, catalogue UGAP, OECP auto.
3. Ajouter sources + connecteurs au SOURCES.md.
4. Ne pas prétendre à l'exhaustivité DECP annuelle tant que le fichier 700 Mo n'est pas ingéré.
