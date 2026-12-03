# Couverture et trous

Inventaire du 2 décembre 2026 (Europe/Paris), complété le même jour pour les aides à l'étranger (détail : [aides-internationales.md](aides-internationales.md) ; liste à jour des points à creuser : [SOURCES.md](../SOURCES.md)). Les postes bien documentés ont une API ouverte. Les autres tiennent dans des PDF, ou dans des chiffres qui changent avec le périmètre.

## Tableau

| Poste | Couverture | Ce qui manque | Pour combler |
|---|---|---|---|
| Aide publique au développement | Bonne | Détail par projet (API CRS en erreur 500) ; prêts AFD hors APD mêlés aux prêts APD dans l'open data ; Proparco par pays ; écolage par pays seulement via questions écrites | Fichier en masse du CRS, document de politique transversale « Développement » 2026, open data AFD filtré, questions écrites |
| Budget de l'UE | Partielle | Retours par programme et par bénéficiaire ; solde net seulement en source secondaire | Financial Transparency System, rapport financier de la Commission, Voies et moyens tome I |
| Organisations internationales | Partielle | Jaune des contributions internationales non retrouvé ; capital des banques multilatérales (BEI, BERD, BAD, BAII) ; OTAN militaire ; DCSD | PAP 105, 110 et 212 ; rapports annuels des banques ; question écrite ; CADA |
| Dette des pays partenaires | Partielle | Annulations par année et par pays après 2017 ; encours des prêts du Trésor par pays | Rapport du Club de Paris, PAP du compte « Prêts à des États étrangers », OCDE DAC1 |
| Ukraine | Partielle | Méthode de valorisation des cessions d'armes ; aide civile officielle ; part française de l'aide UE | Rapport au Parlement du ministère des Armées, Institut de Kiel, documents budgétaires sur la Facilité pour l'Ukraine |
| Zone franc et garanties | Faible | Coût réel des garanties (aucun flux tant qu'elles ne sont pas appelées) | Cour des comptes, Banque de France |
| Défense | Bonne sur le total, faible sur le détail | Programmes d'armement et opérations sous secret ; Ukraine : plusieurs chiffres selon le périmètre | Rapports de la Cour des comptes, rapports parlementaires, projets annuels de performances |
| Santé et hôpitaux | Bonne sur le total | Investissements hospitaliers par établissement ; ATIH et ScanSanté bloquent les robots | Téléchargement manuel, Cour des comptes, DGOS, ARS |
| Achats publics | Bonne | Complétude des DECP à vérifier ; paiements Chorus par fournisseur : pas de jeu ouvert confirmé | BOAMP et TED pour croiser ; demande CADA sur les paiements |
| Subventions aux associations | Partielle | Détail par association : API réservée aux administrations | Jaune, données ouvertes du jaune, demande CADA du détail |
| Aides aux entreprises | Faible | Quatre périmètres, de 59,8 à 211 Md€ ; le Sénat parle d'un défaut de données officielles | Montrer les quatre chiffres avec leur définition ; rapport du Sénat |
| Niches fiscales | Partielle | Open data arrêté à l'édition PLF 2023 ; les suivantes sont en PDF | Voies et moyens tome II en PDF ; extraction ou demande CADA du tableur |
| Charge de la dette | Bonne | Chiffre du PLF 2027 à confirmer ; AFT bloque les robots | Téléchargement manuel sur le site de l'AFT ; Cour des comptes |
| Collectivités et opérateurs | Bonne | Détail des projets financés ; satellites des collectivités | OFGL, DGCL, jaune sur les opérateurs |
| France 2030 | Partielle | Listes de lauréats et bilans bloqués aux robots | Téléchargement manuel ; rapports du SGPI et de la Cour des comptes |

| Prix unitaires commande publique | Faible | DECP = montant marché, pas ligne article ; UGAP/OECP non API | Mandats communaux, CADA factures, rapports CRC |
| Salaires individuels | Faible hors art. 37 | Pas de fichier paie national ; art. 37 dispersé | Moisson des pages >80k hab. ; SIASP agrégé |
| Bénéficiaires effectifs des sociétés | Fermé | RBE accès restreint | INPI (compte) ; s'arrêter au SIREN public |

## Quatre pistes pour combler

### 1. Jaunes et documents de politique transversale

Annexes du projet de loi de finances qui regroupent un sujet sur plusieurs missions (le développement, les associations, les opérateurs). Point d'entrée : <https://www.budget.gouv.fr/documents-budgetaires>.

### 2. Rapports de la Cour des comptes

Exécution du budget de l'État en avril, application des lois de financement de la Sécurité sociale en mai. L'accueil <https://www.ccomptes.fr/> répond 200, mais plusieurs liens profonds échouent en TLS depuis un téléchargement automatique : les ouvrir à la main.

### 3. Questions parlementaires

Réponse officielle chiffrée du gouvernement, comme celle déjà utilisée pour la Chine. Portails : <https://data.assemblee-nationale.fr/> et <https://data.senat.fr/> (200 tous les deux ; certaines pages profondes du Sénat renvoient 403 aux robots).

### 4. Demande CADA

Pour un document administratif non publié : demande écrite à l'administration, puis saisine de la Commission d'accès aux documents administratifs si elle ne répond pas dans le mois. Site : <https://www.cada.fr/> (200). Plateforme d'aide au dépôt : <https://madada.fr/> (200). Les délais et conditions sont à relire sur le site de la CADA avant d'écrire.

Cas d'usage les plus utiles ici : le détail des paiements Chorus par fournisseur, le tableur à jour des niches fiscales, et le détail des subventions par association.

## Ce que le site devra toujours dire

- Distinguer le budget de l'État et l'ensemble des administrations publiques.
- Distinguer dons et prêts, voté et exécuté, brut et net.
- Quand plusieurs chiffres existent pour le même objet (Ukraine, aides aux entreprises, APD Chine), les montrer tous, avec leur définition, plutôt que d'en choisir un.
