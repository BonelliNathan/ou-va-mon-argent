"""Contenu éditorial de SOURCES.md : à creuser, étapes, journal, trous internationaux, corrections."""

A_CREUSER = [
    "CRS de l'OCDE (détail projet par projet, prêts et dons par secteur) : l'API renvoie 500 depuis la machine. Réessayer, ou passer par le fichier en masse (bulk download) du CRS.",
    "Proparco : prêts et participations par pays. Seul l'agrégat OCDE « instruments du secteur privé » (810,6 M€ en 2024) est disponible.",
    "AFD : séparer, par pays, les prêts comptés en APD (concessionnels) des prêts non concessionnels. Le jeu open data mêle les deux et inclut des fonds délégués par l'UE.",
    "Jaune « Contributions de la France aux organisations internationales » : lien officiel non retrouvé. Chercher sur budget.gouv.fr (documents budgétaires, annexes générales).",
    "Capital et contributions aux banques multilatérales (BEI, BERD, BAD/FAD, BAII, BIRD) : aucun montant français sourcé. Pistes : PAP du programme 110, lois de finances autorisant les souscriptions, rapports annuels des banques.",
    "FMI : quote-part portée de 20 155,1 à 30 232,7 millions de DTS (à relire sur Légifrance) ; prêts de DTS via le FRPC et le fonds pour la résilience : montants non trouvés.",
    "OTAN : financement commun militaire (budget militaire, programme d'investissement), porté par le ministère des Armées. Seuls 51 M€ de budget civil (MEAE) sont sourcés.",
    "DCSD (coopération de sécurité et de défense) : montant 2026 cité sans source exploitable, donc non écrit. Lire le PAP 2026 du programme 105.",
    "CNES et ESA : 3,7 Md€ souscrits pour 2026-2028, à relire dans le rapport du CNES. Ce n'est pas une aide : l'essentiel revient en contrats.",
    "Ukraine : chiffre officiel de l'aide civile et financière (prêts P853 de 2022, garanties) et part française de la Facilité pour l'Ukraine (274 M€ en 2025) à relire dans le document budgétaire d'origine.",
    "Zone franc : montant des appels en garantie (BEAC 72,3 M€ en 2022, à relire) et éventuels coûts pour la BCEAO et la BCC (Comores).",
    "Migration : aide liée (Tunisie, Libye) passe surtout par l'UE. Chercher les contributions françaises au fonds fiduciaire d'urgence de l'UE pour l'Afrique.",
    "Mayotte et Comores : montant du plan France-Comores après 2022.",
    "Cour des comptes (notes d'exécution APD et engagements financiers) : liens profonds bloqués à curl ; ouvrir au navigateur.",
    "Budget de l'UE : solde net de la France (contribution moins retours) depuis le rapport financier de la Commission ; page commission.europa.eu limitée (429).",
    "Aide humanitaire totale : additionner FUHS, aide alimentaire programmée, contributions volontaires aux agences et part humanitaire de l'APD (mesure 216 de l'OCDE).",
]

ETAPES = [
    "Relire dans les documents les chiffres marqués « partiel » ou « non vérifié », en commençant par ceux affichés dans index.html.",
    "Extraire les tableaux du document de politique transversale « Développement » 2026 (APD par programme, prévisions, géographie).",
    "Retenter l'API CRS de l'OCDE ou télécharger le fichier en masse pour avoir prêts et dons par pays et par secteur.",
    "Ajouter une série 2020-2024 en euros par pays (conversion avec le taux de change publié par l'OCDE, à documenter).",
    "Compléter le bloc organisations internationales avec le jaune des contributions internationales.",
    "Remplacer les chiffres « premiers trouvés » de index.html par des séries annuelles et une vue par année.",
    "Préparer le dépôt GitHub privé : voir LISEZMOI-push.md (le jeton actuel ne permet pas de créer le dépôt).",
]

JOURNAL = [
    ("2026-12-03", "Grain local : communes OFGL/CIC, DECP échantillon, salaires, connecteurs 8 OK/2 KO, onglets UI, challenge voix haute."),
    ("2026-12-02 matin", "Page de cadrage et inventaire des postes de dépense rédigés (hors dépôt, sur la page Canvas)."),
    ("2026-12-02 10:31", "Premier site statique : catalogue de 58 sources, cas de l'aide à la Chine, couverture et trous. Création du dépôt GitHub refusée par le jeton (LISEZMOI-push.md)."),
    ("2026-12-02 11:00", "Recensement de toutes les aides et transferts vers l'étranger : 30 sources ajoutées (OCDE DAC1, DAC3A, AFD, dette, Ukraine, organisations internationales, climat, zone franc). Tableau par pays dans data/aide-par-pays.json. index.html devient une vue graphique ; docs/sources.md fusionné dans SOURCES.md."),
]

TROUS_INTL = [
    {"poste": "Aide publique au développement", "couverture": "Bonne", "niveau": "bonne",
     "manque": "Détail par projet (CRS en panne) ; prêts AFD hors APD mêlés aux prêts APD ; Proparco par pays",
     "pistes": "Fichier en masse du CRS, document de politique transversale, open data AFD filtré"},
    {"poste": "Organisations internationales", "couverture": "Partielle", "niveau": "partielle",
     "manque": "Jaune des contributions internationales non retrouvé ; capital des banques multilatérales ; OTAN militaire",
     "pistes": "budget.gouv.fr, PAP 105, 110 et 212, rapports annuels des banques"},
    {"poste": "Dette des pays partenaires", "couverture": "Partielle", "niveau": "partielle",
     "manque": "Annulations par année et par pays après 2017 ; encours des prêts du Trésor par pays",
     "pistes": "Rapport annuel du Club de Paris (part France), PAP du compte de prêts, OCDE DAC1 ligne dette"},
    {"poste": "Ukraine", "couverture": "Partielle", "niveau": "partielle",
     "manque": "Méthode de valorisation des cessions d'armes ; aide civile officielle ; part UE",
     "pistes": "Rapport au Parlement du ministère des Armées, Kiel, PLF (prélèvement UE)"},
    {"poste": "Zone franc et garanties", "couverture": "Faible", "niveau": "faible",
     "manque": "Coût réel des garanties ; aucun flux tant qu'elles ne sont pas appelées",
     "pistes": "Cour des comptes, compte de concours financiers, Banque de France"},
]

PATCHES = {
    "ocde-dac2a": {
        "test": "200. Extraction France vers tous les receveurs, 2020-2024, 7 mesures (net, brut, dons, prêts, remboursements, multilatéral imputé, humanitaire) dans data/raw/. Pas d'unité euro (404) : dollars seulement.",
        "figure": "APD nette 2024 : 15 074 M$ (brute 18 082 M$, dons 13 277 M$, prêts bruts 4 714 M$). Afrique 3 339 M$ nets. Premier pays : Côte d'Ivoire 444 M$.",
        "feeds": "data/aide-par-pays.json et tableau par pays de index.html.",
        "montant": "15 074 M$", "annee": "2024", "nature": "dons et prêts", "mesure": "versements nets et bruts", "par_pays": "oui",
    },
    "kiel-ukraine": {
        "figure": "France, fin août 2026 (31e édition) : 6,23 Md€ militaire, 7,91 Md€ bilatéral ; 27,16 Md€ en ajoutant 19,3 Md€ de part de l'aide UE attribuée à la France par l'institut. Chiffres relus dans le CSV de Chiffres publics.",
        "fiabilite": "vérifié",
    },
}
