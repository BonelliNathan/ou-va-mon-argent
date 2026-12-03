# CADA : Chorus Pro, factures et prix unitaires

Document du 3 décembre 2026 (Europe/Paris). Pour préparer des demandes **ciblées**, pas un dump national.

## Ce que dit la CADA (sources ouvertes)

### 1. Dump Chorus / bases de paiements de l'État — avis 201803461 (18 avril 2019)

- Demande : toutes les informations « communicables » des bases Chorus 2012-2017, format brut réutilisable.
- Administration : ministère de l'Économie / AIFE.
- Constats repris dans l'avis : ~58 500 utilisateurs, **plus de 10 millions de paiements par an**, ~690 000 marchés et 767 000 bons de commande créés par an ; Chorus Pro visait >95 millions de factures.
- Motivation du refus validée : volume, hétérogénéité, secrets protégés (L311-5 et L311-6 CRPA), **charge disproportionnée** (L311-2).
- Sens : **avis défavorable**.
- Lien : <https://www.cada.fr/201803461>

### 2. Prix unitaires des marchés — avis 20231923 (séance 5 nov. 2023) + conseil 20221455 (21 avril 2022)

- Demande à l'UGAP (journaliste) : bons de commande, livrables et fiches d'évaluation d'une mission de conseil.
- Doctrine : une fois signé, le marché est un document administratif communicable, **sous réserve du secret des affaires**.
- Communicables en principe : acte d'engagement, **prix global** de l'offre, prestations, DCE (RC, CCAP, CCTP…).
- **Non communicables en principe aux tiers** : bordereau des **prix unitaires**, décomposition du prix global et forfaitaire, détail quantitatif estimatif, mémoire technique.
- Depuis le conseil **20221455** : factures, bons de commande, acomptes, décomptes d'exécution ne sont communicables **qu'après occultation des prix unitaires** (ou de la décomposition du forfait).
- Sens sur l'espèce UGAP : avis **favorable** à la communication des bons de commande et fiches d'évaluation **sous occultation** le cas échéant (lire l'avis complet pour le détail des livrables).
- Lien explore : <https://www.data.gouv.fr/explore/cada/20231923>



### 3. Mandats de paiement communaux — avis 20226583 (15 déc. 2022)

- Demande à la DGFiP : mandats / bordereaux (comptes 6226, 6227, 6532) pour la commune de **Bouchain**.
- Fondement : art. **L2121-26 CGCT** — toute personne peut demander communication des comptes de la commune (maire ou services de l'État).
- Doctrine : le droit porte sur l'ensemble des écritures et documents comptables, y compris pièces justificatives, **au fur et à mesure**.
- **Communicables** : mandats, bordereaux, journaux divisionnaires — **pièce par pièce**, sous occultation des secrets (secret avocat pour 6227, etc.).
- **Non** : demande « tous les mandats de tous les comptes sur N années » sans précision → souvent refusée comme trop large / disproportionnée.
- Lien explore : <https://www.data.gouv.fr/explore/cada/20226583>

### 4. Factures — avis 202400320 (15 févr. 2024)

- Prix **global** d'une facture : communicable.
- **Prix unitaires** : à occultation (secret des affaires, art. L311-6 CRPA ; renvoi avis 20221246 et conseil 20221455).
- Lien : <https://www.data.gouv.fr/explore/cada/202400320>

### 5. Bordereau de prix / DQE — avis 20237174 (1er nov. 2024)

- Communicables : acte d'engagement, prix global, prestations, DCE, prix global **par tranche**.
- Non communicables aux tiers : bordereau des prix unitaires, DPGF, DQE, mémoire technique.
- Exécution : factures / bons de commande / acomptes **après occultation des unitaires**.
- Lien : <https://www.data.gouv.fr/explore/cada/20237174>

## Modèle de demande — mandats d'une commune (ciblée)

```
Objet : Communication de documents comptables (art. L2121-26 CGCT et L311-1 CRPA)

Madame la Maire / Monsieur le Directeur départemental des finances publiques,

Je demande la communication, en format électronique ouvert le cas échéant, des documents suivants :

1. Les mandats de paiement et bordereaux de mandats imputés au compte [ex. 6063 / 2184 / 011]
   pour la période du [date] au [date], relatifs à la commune de [Nom] ;
2. Les pièces justificatives (factures) attachées à ces mandats, après occultation des seuls
   prix unitaires et éléments relevant du secret des affaires (conseil CADA 20221455 ;
   avis 202400320 et 20226583).

La demande est limitée à ces comptes et à cette période (pas un dump exhaustif multi-années
tous comptes). Je souhaite une réponse dans le délai d'un mois.

Cordialement,
[Nom]
```

## Open data : état des lieux (3 déc. 2026)

Sondes data.gouv (« mandats de paiement », « détail des factures », « bordereau des prix »,
« grand livre », « dépenses fournisseurs ») : **0 jeu pertinent**.
Portails Nantes, Bordeaux, Strasbourg, Rennes, Paris, Toulouse : marchés / BP / CA, **pas** de
journal des mandats ni de factures ligne à ligne avec €/unité.
Conséquence : le chemin réaliste pour un prix unitaire reste une **demande CADA ciblée**,
avec occultation probable des unitaires — ou une publication volontaire rare.

## Conséquence pour la « chaise à 650 € »

Même une CADA gagnée ne livre en général **pas** le prix unitaire catalogue ou facturé. L'open data (DECP, marchés Nantes) donne le **montant du marché** ou une **tranche**, rarement la ligne article.

## Modèle de demande CADA / CRPA (ciblée)

Adresser d'abord à l'autorité détentrice (mairie, UGAP, ministère), puis CADA après refus ou silence d'un mois.

```
Objet : Demande de communication de documents administratifs (articles L311-1 et s. du CRPA)

Madame, Monsieur,

Sur le fondement du livre III du code des relations entre le public et l'administration,
je demande la communication des documents suivants, dans un format électronique ouvert
et réutilisable lorsque disponible :

1. L'acte d'engagement et les pièces du marché public [référence / objet / date / acheteur]
   relatif à [mobilier de bureau / …], y compris le prix global retenu ;
2. Les bons de commande et factures d'exécution de ce marché pour la période [dates],
   après occultation des seuls éléments relevant du secret des affaires
   (prix unitaires / décomposition détaillée), conformément à la doctrine CADA
   (conseil n°20221455 ; avis n°20231923) ;
3. Le cas échéant, la délibération autorisant l'achat ou le recours à la centrale d'achat.

Je ne demande pas un extrait massif de Chorus ni l'intégralité d'une base de paiements
(voir avis CADA n°201803461 : charge disproportionnée).

Je souhaite une réponse dans le délai d'un mois. À défaut, je saisirai la CADA.

Cordialement,
[Nom]
[Adresse / courriel]
```

### Variante Chorus Pro (État)

Remplacer le point 1-2 par : « les données de paiement du marché [ID Chorus / n° EJ] pour l'ordonnateur [ministère], limitées à ce marché, avec occultation des prix unitaires ». Éviter toute demande « toute la base Chorus ».

### Ce qui est typiquement obtenu / refusé

| Demande | Issue probable |
|---|---|
| Dump Chorus multi-années | Refus (201803461) |
| Un marché + prix global | Souvent communicable |
| Bordereau prix unitaires | Refus (secret des affaires) |
| Factures avec €/unité visibles | Occultation des unitaires |
| BP / compte administratif publié | Déjà en ligne parfois (Nantes, OFGL) |
| Mandats ciblés (1 compte, 1 période) | Souvent communicables (20226583), occultations |
| Tous les mandats multi-années | Souvent refus / disproportionné |

## Jeux CADA en open data

- <https://www.data.gouv.fr/datasets/avis-et-conseils-de-la-cada>
- API de recherche historique : mentionnée sur la fiche data.gouv (`http://cada.data.gouv.fr/api/` — à retester ; non utilisée avec succès ici pour UGAP).


## Modèle de demande ciblée — BPU / prix d'un accord-cadre (à envoyer par Nathan, rien n'a été envoyé)
*Doctrine : les prix unitaires du titulaire retenu ne sont en principe pas communicables (secret des affaires), mais **le prix global, l'acte d'engagement et les pièces annexées à une délibération ou une décision publique le sont**. On demande donc ce qui est communicable et on accepte l'occultation.*

**Objet :** Demande de communication de documents administratifs (art. L311-1 et suivants du CRPA) — marché n° [N°] « [objet] » (titulaire : [titulaire]).

Madame, Monsieur,
Sur le fondement des articles L311-1 et suivants du code des relations entre le public et l'administration, je vous prie de me communiquer, par courriel et dans un format réutilisable (PDF texte ou tableur) :
1. l'acte d'engagement signé du marché n° [N°] et ses annexes financières **dans la mesure où elles sont communicables** (à défaut, avec occultation des seuls éléments couverts par le secret des affaires, art. L311-6 CRPA) ;
2. les éventuelles délibérations ou décisions approuvant le marché ou ses avenants, avec leurs annexes (bordereau de prix révisé le cas échéant) ;
3. l'avis d'attribution ou le rapport d'analyse des offres indiquant le nombre d'offres reçues et le motif du choix.
Je vous remercie de bien vouloir indiquer la voie de recours (CADA) en cas de refus.
Veuillez agréer…

**Cibles proposées (ordre de valeur) :** (1) Ville de Marseille — un marché de fournitures à offre unique du jeu DECP (objet et motif) ; (2) un marché subséquent Resah/UniHA d'un CHU (pour tester H-R1) ; (3) Saint-Carreuc ou Luitré-Dompierre : pourquoi l'offre la moins chère n'a pas été retenue (Saint-Carreuc). En cas de silence 1 mois : saisine de la CADA (modèle sur cada.fr).
