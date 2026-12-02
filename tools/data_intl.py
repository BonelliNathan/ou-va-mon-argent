"""Sources sur les aides et transferts de la France vers d'autres États et organisations.

Ajoutées le 2 décembre 2026 (Europe/Paris). Champs en plus du format commun :
  montant, annee, nature (don, prêt, annulation, contribution, garantie, imputé),
  mesure (brut/net, engagement/versement/crédits votés), par_pays (oui/non/partiel),
  fiabilite (vérifié, partiel, non vérifié).
"""

CATEGORIES_INTL = [
    {"id": "dette-ext", "label": "Dette des pays partenaires (annulations, prêts d'État)"},
    {"id": "intl", "label": "Autres flux internationaux (humanitaire, climat, zone franc)"},
]


def S(id, name, categories, url, scope, *, api=False, api_detail="", api_example="",
      fmt="PDF", licence="Licence Ouverte (documents publics)", history="", update="",
      ease=2, test="", verified=True, unverified_reason="", feeds="", figure="",
      montant="", annee="", nature="", mesure="", par_pays="non", fiabilite="vérifié"):
    return {
        "id": id, "name": name, "categories": categories, "url": url, "scope": scope,
        "api": api, "api_detail": api_detail, "api_example": api_example, "format": fmt,
        "licence": licence, "history": history, "update": update, "ease": ease,
        "test": test, "verified": verified, "unverified_reason": unverified_reason,
        "feeds": feeds, "figure": figure, "montant": montant, "annee": annee,
        "nature": nature, "mesure": mesure, "par_pays": par_pays, "fiabilite": fiabilite,
    }


OECD = "Conditions d'utilisation de l'OCDE, à lire avant réutilisation"
AN = "Documents parlementaires publics (réutilisation libre avec mention de la source)"


def sources():
    out = []
    out.append(S(
        "ocde-dac1", "OCDE, APD de la France par canal et par type (DAC1)", ["apd", "oi"],
        "https://sdmx.oecd.org/public/rest/data/OECD.DCD.FSD,DSD_DAC1@DF_DAC1,1.8/FRA......?startPeriod=2024&endPeriod=2024&format=csvfilewithlabels",
        "Totaux France : bilatéral, multilatéral par famille (UE, IDA, ONU, banques régionales), réfugiés en France, étudiants (écolage), dette, aide budgétaire, frais administratifs, instruments du secteur privé. Seul jeu OCDE disponible en euros.",
        api=True, api_detail="SDMX REST sans clé. Clé à 7 dimensions, FRA en premier. Unité « National currency » = euros.",
        api_example='curl -sS "https://sdmx.oecd.org/public/rest/data/OECD.DCD.FSD,DSD_DAC1@DF_DAC1,1.8/FRA......?startPeriod=2020&endPeriod=2024&format=csvfilewithlabels"',
        fmt="CSV, JSON, XML", licence=OECD, history="Testé de 2020 à 2024", update="Préliminaire en avril, définitif en fin d'année",
        ease=5, test="200, CSV de 316 Ko pour 2024. Extraction 2020-2024 dans data/raw/dac1_5y.csv.",
        feeds="Graphique « aide par canal » et data/aide-par-pays.json (rubrique canaux).",
        figure="APD nette 2024 : 13 937 M€ (15 074 M$), dont bilatéral 7 755 M€ et multilatéral 6 183 M€ ; institutions UE 3 533 M€ ; réfugiés en France 1 135 M€ ; étudiants 1 020 M€ dont écolage 827 M€ ; dette 94 M€.",
        montant="13 937 M€", annee="2024", nature="dons, prêts, annulations, coûts imputés", mesure="versements nets",
        par_pays="non"))
    out.append(S(
        "ocde-dac3a", "OCDE, engagements d'APD par pays (DAC3A)", ["apd"],
        "https://sdmx.oecd.org/public/rest/data/OECD.DCD.FSD,DSD_DAC2@DF_DAC3A,1.7/FRA.ALLR..USD.V?startPeriod=2024&endPeriod=2024&format=csvfilewithlabels",
        "Engagements (promesses de l'année) par pays receveur : APD engagée, dons, prêts, coopération technique, souscriptions au capital.",
        api=True, api_detail="SDMX REST sans clé. Mesures 305 (APD), 301 (dons), 304 (prêts), 306 (coopération technique), 310 (capital). Dollars seulement.",
        api_example='curl -sS "https://sdmx.oecd.org/public/rest/data/OECD.DCD.FSD,DSD_DAC2@DF_DAC3A,1.7/FRA..305.USD.V?startPeriod=2020&endPeriod=2024&format=csvfilewithlabels"',
        fmt="CSV, JSON, XML", licence=OECD, history="Testé de 2020 à 2024", update="Fin d'année",
        ease=5, test="200. Extractions mesures 305 et 304 dans data/raw/.",
        feeds="Colonnes « engagements » de data/aide-par-pays.json.",
        figure="Engagements d'APD 2024, tous receveurs : 18 506 M$, dont dons 13 384 M$ et prêts 5 031 M$.",
        montant="18 506 M$", annee="2024", nature="dons et prêts", mesure="engagements", par_pays="oui"))
    out.append(S(
        "afd-concours", "AFD, concours signés par pays et par produit (open data)", ["apd", "dette-ext"],
        "https://opendata.afd.fr/api/explore/v2.1/catalog/datasets/les-concours-de-l-afd/records?limit=1",
        "Chaque financement signé par l'AFD : pays, prêt ou subvention, montant, année de signature, fonds délégués (UE ou autres bailleurs).",
        api=True, api_detail="Opendatasoft v2.1 sans clé. Agrégation possible : select=sum(...), group_by, where=year(annee_signature)=2024.",
        api_example='curl -sSG "https://opendata.afd.fr/api/explore/v2.1/catalog/datasets/les-concours-de-l-afd/records" --data-urlencode "select=groupe_de_produit,sum(sum_transaction_value_text) as total" --data-urlencode "where=year(annee_signature)=2024" --data-urlencode "group_by=groupe_de_produit"',
        fmt="JSON, CSV", licence="Licence Ouverte", history="Signatures 2016 à 2026 (années complètes à partir de 2019)", update="Régulière",
        ease=5, test="200. Agrégats 2024 enregistrés dans data/afd-concours-2024.json.",
        feeds="data/afd-concours-2024.json ; prêts contre subventions de l'AFD par pays.",
        figure="Signatures 2024 : 7 485 M (prêts 6 113, subventions 1 372, dont 345 de fonds délégués). Devise non précisée par le jeu, vraisemblablement euros.",
        montant="7 485 M (devise non précisée)", annee="2024", nature="prêts et subventions", mesure="engagements signés",
        par_pays="oui", fiabilite="partiel",
        unverified_reason="Inclut des prêts non concessionnels (Brésil, Mexique, Afrique du Sud), hors APD, et de l'argent délégué par l'UE. Ne pas additionner à l'APD."))
    out.append(S(
        "dpt-developpement-2026", "Document de politique transversale 2026 « Politique française en faveur du développement »", ["apd"],
        "https://www.assemblee-nationale.fr/dyn/contenu/visualisation/1090070/file/1-DPT2026_Developpement.pdf",
        "Le « jaune » de l'APD : tous les programmes qui y contribuent (P110, P209, P365, P384, P851, P853, écolage, réfugiés), prévisions d'APD, ventilation géographique.",
        fmt="PDF", licence=AN, history="Un document par loi de finances", update="Annuelle, en octobre",
        ease=2, test="200, PDF de 2,4 Mo.", feeds="Docs aides-internationales.md ; contrôle des chiffres budgétaires.",
        figure="Non relu en détail : à extraire (tableaux par programme).",
        nature="tous", mesure="crédits votés et prévisions d'APD", par_pays="partiel", fiabilite="partiel"))
    out.append(S(
        "pap-2026-prets-etats", "PAP 2026, compte de concours financiers « Prêts à des États étrangers » (P851, P853)", ["dette-ext", "apd"],
        "https://www.assemblee-nationale.fr/dyn/contenu/visualisation/1088092/file/PAP2026_CS_CCF_Prets_Etats_etrangers_ZE.pdf",
        "Prêts du Trésor à des États étrangers (P851, liés aux exportations françaises), prêts à l'AFD (P853), prêts exceptionnels (Ukraine, Moldavie en 2022).",
        fmt="PDF", licence=AN, history="Un PAP par an", update="Annuelle",
        ease=2, test="200, PDF de 512 Ko. Montants P851 relus dans le texte.",
        feeds="Graphique budget de l'État (hors budget général) ; docs aides-internationales.md.",
        figure="P851, LFI 2026 : 600 M€ d'autorisations d'engagement, 828,6 M€ de crédits de paiement. P853 : 100 M€ de crédits de paiement (source Sénat, non relu dans ce PDF).",
        montant="828,6 M€ (P851, CP)", annee="2026", nature="prêts", mesure="crédits votés", par_pays="non"))
    out.append(S(
        "pap-2026-p384-fsd", "PAP 2026, programme 384 (Fonds de solidarité pour le développement)", ["apd", "intl"],
        "https://www.budget.gouv.fr/documentation/file-download/28175",
        "Le FSD, alimenté historiquement par la taxe sur les billets d'avion et la taxe sur les transactions financières, budgétisé dans le programme 384 depuis 2025 : Fonds vert, Fonds mondial, Gavi, Unitaid, IFFIm.",
        fmt="PDF", licence="Licence Ouverte", history="Depuis 2025", update="Annuelle",
        ease=1, test="200 mais page anti-robot de 212 octets (Incapsula) : PDF non récupéré par curl.",
        verified=False, unverified_reason="Lien bloqué par l'anti-robot ; chiffres repris d'une recherche web et du rapport du Sénat.",
        feeds="Docs aides-internationales.md.",
        figure="738 M€ en 2026 (MEAE 487 M€, Trésor 251 M€ dont Fonds vert 141,8 M€).",
        montant="738 M€", annee="2026", nature="contributions (dons)", mesure="crédits votés", fiabilite="non vérifié"))
    out.append(S(
        "ccomptes-neb-apd-2026", "Cour des comptes, note d'exécution budgétaire 2026 « Aide publique au développement »", ["apd"],
        "https://www.ccomptes.fr/sites/default/files/2026-04/NEB-2026-Aide-publique-au-developpement.pdf",
        "Exécution réelle des programmes 110, 209 et 365 (et FSD) : écarts entre crédits votés et dépensés.",
        fmt="PDF", licence="Licence Ouverte", history="Une note par exercice", update="Avril",
        ease=1, test="Échec curl : connexion coupée (même blocage TLS que les autres pages ccomptes.fr).",
        verified=False, unverified_reason="Site injoignable par curl depuis la machine ; à ouvrir au navigateur.",
        feeds="Docs aides-internationales.md (exécution).",
        nature="tous", mesure="exécution (CP consommés)", fiabilite="non vérifié"))
    out.append(S(
        "an-rapport-apd-plf2026", "Assemblée nationale, rapport spécial APD du PLF 2026 (commission des finances)", ["apd", "intl"],
        "https://www.assemblee-nationale.fr/dyn/17/rapports/cion_fin/l17b1996-tiii-a4_rapport-fond.pdf",
        "Crédits des programmes 110, 209 et 365 ; Fonds d'urgence humanitaire et de stabilisation (FUHS) ; aide alimentaire programmée ; prêts AFD.",
        fmt="PDF", licence=AN, history="Un rapport par PLF", update="Octobre-novembre",
        ease=2, test="200, PDF de 1 Mo. Tableau FUHS et aide alimentaire relus.",
        feeds="Bloc « humanitaire » de la vue internationale.",
        figure="FUHS : 194 M€ prévus en 2026 (tableau d'évolution) ; aide alimentaire programmée : 50 M€.",
        montant="194 M€ (FUHS)", annee="2026", nature="dons", mesure="crédits votés", par_pays="non"))
    out.append(S(
        "suivipublic-apd-2026", "SuiviPublic, mission « Aide publique au développement » 2026", ["apd"],
        "https://suivipublic.fr/budget/2026/missions/AD",
        "Lecture des crédits de la mission par programme, source secondaire.",
        fmt="HTML", licence="Non précisée", history="2026", update="Non précisée",
        ease=3, test="200, page HTML de 109 Ko.", feeds="Contrôle croisé seulement.",
        nature="tous", mesure="crédits votés", fiabilite="partiel",
        unverified_reason="Source secondaire non officielle : vérifier dans le PAP."))
    return out


def sources_b():
    out = []
    out.append(S(
        "an-qe-4277-dette", "Assemblée nationale, question écrite 4277 : annulations de dette (Club de Paris, PPTE, C2D)", ["dette-ext"],
        "https://questions.assemblee-nationale.fr/q17/17-4277QE.htm",
        "Bilan officiel des annulations de dette accordées par la France depuis 1989 et des contrats de désendettement et de développement (C2D).",
        fmt="HTML", licence=AN, history="Réponse publiée le 17 juin 2025", update="Ponctuelle",
        ease=3, test="200, page HTML de 96 Ko.", feeds="Bloc « dette » ; docs aides-internationales.md.",
        figure="Annulations multilatérales (Club de Paris, PPTE) depuis 1989 : 17,6 Md€, dont 589 M€ de 2017 à 2024. C2D et annulations bilatérales additionnelles : 5,7 Md€ (Côte d'Ivoire 2,8 Md€, Cameroun 945 M€, Congo 818 M€). Pas de nouveau C2D en 2025.",
        montant="17,6 Md€ + 5,7 Md€", annee="cumul 1989-2024", nature="annulations", mesure="cumul annulé", par_pays="partiel"))
    out.append(S(
        "club-de-paris", "Club de Paris, rapports annuels", ["dette-ext"],
        "https://clubdeparis.org/sites/clubdeparis/accueil/donnees-publications/rapports-annuels.html",
        "Traitements de dette souveraine décidés par les créanciers publics, encours par pays débiteur (tous créanciers confondus).",
        fmt="PDF", licence="Non précisée", history="Rapports annuels depuis les années 2000", update="Annuelle",
        ease=2, test="200 (page des rapports). Rapport 2025 hébergé par le Trésor : 200, PDF de 6,4 Mo.",
        feeds="Docs aides-internationales.md.", nature="annulations, rééchelonnements", mesure="traitements accordés",
        par_pays="oui", fiabilite="partiel", unverified_reason="Part française des créances non relue dans le rapport."))
    out.append(S(
        "an-qe-4014-algerie", "Assemblée nationale, question écrite 4014 : APD de la France à l'Algérie", ["apd"],
        "https://questions.assemblee-nationale.fr/q17/17-4014QE.htm",
        "Montant et composition de l'APD comptée pour l'Algérie : bourses et coûts imputés des étudiants algériens en France, projets.",
        fmt="HTML", licence=AN, history="Réponse 2025", update="Ponctuelle",
        ease=3, test="200, page HTML de 78 Ko.", feeds="Fiche Algérie de la vue internationale.",
        figure="2023 : 136 M€ d'APD, dont 128 M€ pour les étudiants algériens en France (16,1 M€ de bourses, 111,8 M€ de coûts imputés). 2024 : 140 M€, dont 132,5 M€ d'écolage ; projets en Algérie 5,3 M€.",
        montant="140 M€", annee="2024", nature="coûts imputés (dépensés en France) et dons", mesure="versements", par_pays="oui",
        fiabilite="partiel", unverified_reason="Chiffres 2024 repris de la synthèse de recherche, à relire dans la page."))
    out.append(S(
        "focus2030-algerie-chine", "Focus 2030, fiche 3 : l'APD ne finance ni l'Algérie ni la Chine", ["apd"],
        "https://focus2030.org/fiche-3-decryptage-dune-fake-news-non-laide-publique-au-developpement-de-la-france-ne-finance-pas-lalgerie-ni-la-chine/",
        "Décryptage associatif des chiffres Algérie et Chine, renvoie aux données OCDE.",
        fmt="HTML", licence="Non précisée", history="Fiche récente", update="Ponctuelle",
        ease=3, test="200.", feeds="Fiches Algérie et Chine.", nature="analyse", mesure="versements",
        fiabilite="partiel", unverified_reason="Source associative secondaire."))
    out.append(S(
        "ambassade-algerie-apd", "Ambassade de France en Algérie, page APD", ["apd"],
        "https://dz.diplomatie.gouv.fr/fr/laide-publique-au-developpement-francaise-en-algerie",
        "Présentation officielle de l'APD française en Algérie.",
        fmt="HTML", licence="Licence Ouverte", ease=3, test="200, page de 31 Ko.",
        feeds="Fiche Algérie.", nature="présentation", fiabilite="partiel",
        unverified_reason="Montants non relus dans la page."))
    out.append(S(
        "chiffrespublics-ukraine", "Chiffres publics, estimations de l'aide à l'Ukraine (CSV)", ["defense"],
        "https://chiffrespublics.fr/donnees/debat-aide-a-l-ukraine.csv",
        "Tableau des estimations publiques de l'aide française à l'Ukraine, avec ce qui est compté ou non et le lien vers la source primaire (ministère des Armées, Institut de Kiel).",
        api=True, api_detail="Fichier CSV direct, séparateur point-virgule.",
        api_example='curl -sS "https://chiffrespublics.fr/donnees/debat-aide-a-l-ukraine.csv"',
        fmt="CSV", licence="Non précisée", history="Depuis 2022", update="Ponctuelle",
        ease=5, test="200, CSV de 3,4 Ko relu.", feeds="Bloc Ukraine de la vue internationale.",
        figure="Militaire, ministère des Armées : 6,5 Md€ cumulés à fin 2025, dont jusqu'à 2,1 Md€ via la FEP. Kiel, fin août 2026 : 7,91 Md€ bilatéraux (militaire 6,2, humanitaire 0,9, financier 0,8) ; 27,16 Md€ en ajoutant 19,3 Md€ de part de l'aide UE attribuée à la France par l'institut.",
        montant="6,5 Md€ (militaire) ; 7,91 Md€ (bilatéral Kiel)", annee="cumul 2022-2025 / 2022-août 2026",
        nature="cessions, dons, prêts, garanties", mesure="engagements et livraisons (méthodes différentes)", par_pays="oui"))
    out.append(S(
        "an-avis-action-exterieure", "Assemblée nationale, avis Action extérieure de l'État, PLF 2026 (programme 105)", ["oi"],
        "https://www.assemblee-nationale.fr/dyn/17/rapports/cion_afetr/l17b1990-ti_rapport-avis.pdf",
        "Contributions internationales obligatoires et volontaires : opérations de maintien de la paix de l'ONU, ONU et agences, OTAN (budget civil), OCDE, Facilité européenne pour la paix.",
        fmt="PDF", licence=AN, history="Un avis par PLF", update="Octobre",
        ease=2, test="200, PDF de 1,6 Mo. Montants relus dans le texte.",
        feeds="Bloc « organisations internationales ».",
        figure="2026, action 4 du programme 105 : 205,4 M€ pour les opérations de maintien de la paix (quote-part 4,6 %, 6e contributeur) et 398 M€ de contributions (ONU et agences 277 M€, OTAN 51 M€, OCDE 24 M€). Facilité européenne pour la paix : 104 M€.",
        montant="603 M€ (+104 M€ FEP)", annee="2026", nature="contributions obligatoires", mesure="crédits votés", par_pays="non"))
    out.append(S(
        "pap-2026-action-exterieure", "PAP 2026, mission « Action extérieure de l'État »", ["oi"],
        "https://www.assemblee-nationale.fr/dyn/dyn/contenu/visualisation/1087939/file/PAP2026_BG_Action_exterieure_Etat_AA.pdf",
        "Détail des contributions internationales par organisation (justification au premier euro du programme 105).",
        fmt="PDF", licence=AN, ease=2, test="200, PDF de 2,1 Mo.",
        feeds="À extraire : tableau des contributions par organisation.",
        figure="Non relu en détail.", nature="contributions", mesure="crédits votés", fiabilite="partiel"))
    out.append(S(
        "gavi-france", "Gavi, profil donateur France", ["oi", "intl"],
        "https://www.gavi.org/investing-gavi/funding/donor-profiles/france",
        "Engagements de la France envers l'Alliance du vaccin.",
        fmt="HTML", licence="Non précisée", ease=3, test="200, page de 194 Ko.",
        feeds="Bloc santé mondiale.", figure="Engagement de 500 M€ pour 2026-2030 (repris de la recherche).",
        montant="500 M€", annee="2026-2030", nature="contribution (don)", mesure="engagement pluriannuel",
        fiabilite="partiel", unverified_reason="Montant non relu dans la page."))
    out.append(S(
        "an-qe-15647-fonds-mondial", "Assemblée nationale, question écrite 15647 : Fonds mondial", ["oi", "intl"],
        "https://questions.assemblee-nationale.fr/q17/17-15647QE.htm",
        "Contribution française au Fonds mondial de lutte contre le sida, la tuberculose et le paludisme.",
        fmt="HTML", licence=AN, ease=3, test="200.", feeds="Bloc santé mondiale.",
        figure="660 M€ pour 2026-2028 (repris de la recherche).", montant="660 M€", annee="2026-2028",
        nature="contribution (don)", mesure="engagement pluriannuel",
        fiabilite="partiel", unverified_reason="Montant non relu dans la page."))
    out.append(S(
        "gpe-pledges", "Partenariat mondial pour l'éducation, promesses de dons", ["oi"],
        "https://www.globalpartnership.org/fr/funding/replenishment/financing-gpe-2030/pledges",
        "Promesses des donateurs au GPE pour 2026-2030.",
        fmt="HTML", licence="Non précisée", ease=1, test="403 (blocage du site).",
        verified=False, unverified_reason="Page refusée à curl ; montant repris d'une recherche web.",
        feeds="Bloc organisations internationales.", figure="France : 126,6 M€ pour 2026-2030.",
        montant="126,6 M€", annee="2026-2030", nature="contribution (don)", mesure="engagement pluriannuel", fiabilite="non vérifié"))
    out.append(S(
        "an-avis-apd-tome3", "Assemblée nationale, avis APD du PLF 2026 (tome III, open data HTML)", ["apd", "intl"],
        "https://www.assemblee-nationale.fr/dyn/opendata/AVISANR5L17B1990-tIII.html",
        "Avis de la commission des affaires étrangères : FSD, Fonds vert pour le climat, contributions multilatérales.",
        fmt="HTML", licence=AN, ease=3, test="200, 983 Ko.",
        feeds="Bloc climat.", figure="Fonds vert pour le climat : 135,1 M€ en 2026 (repris de la recherche).",
        montant="135,1 M€", annee="2026", nature="contribution (don)", mesure="crédits votés",
        fiabilite="partiel", unverified_reason="Montant non relu dans la page."))
    out.append(S(
        "ecologie-finance-climat-2024", "Ministère de la Transition écologique, finance climat internationale 2024", ["intl"],
        "https://www.ecologie.gouv.fr/presse/france-poursuit-son-engagement-financier-faveur-laction-climatique-mondiale-2024",
        "Financements climat de la France vers les pays en développement (prêts et dons, AFD, Proparco, multilatéral).",
        fmt="HTML", licence="Licence Ouverte", ease=1, test="Échec curl (connexion sans réponse).",
        verified=False, unverified_reason="Site injoignable par curl ; chiffre repris d'une recherche web.",
        feeds="Bloc climat.", figure="7,2 Md€ en 2024, dont 3 Md€ pour l'adaptation ; objectif 6 Md€ par an (2021-2025).",
        montant="7,2 Md€", annee="2024", nature="prêts et dons (majoritairement prêts AFD)", mesure="engagements (méthode française)",
        fiabilite="non vérifié"))
    out.append(S(
        "tresor-zone-franc", "Direction générale du Trésor, coopération monétaire de la zone franc", ["intl"],
        "https://www.tresor.economie.gouv.fr/tresor-international/la-zone-franc/les-principes-et-modalites-de-fonctionnement-de-la-cooperation-monetaire",
        "Garantie de convertibilité de l'État aux banques centrales BCEAO (Afrique de l'Ouest), BEAC (Afrique centrale) et BCC (Comores) ; comptes d'opérations.",
        fmt="HTML", licence="Licence Ouverte", ease=3, test="200, 32 Ko.",
        feeds="Bloc zone franc.", figure="Garantie illimitée de convertibilité ; plus de compte d'opérations pour la BCEAO depuis janvier 2020. Aucun appel en garantie chiffré trouvé.",
        nature="garantie (pas un flux tant qu'elle n'est pas appelée)", mesure="engagement hors bilan", fiabilite="vérifié"))
    out.append(S(
        "ccomptes-zone-franc", "Cour des comptes, document 69581 (garanties zone franc)", ["intl"],
        "https://www.ccomptes.fr/fr/documents/69581",
        "Coût budgétaire de la garantie de change accordée à la BEAC.",
        fmt="PDF", licence="Licence Ouverte", ease=1, test="Échec curl (même blocage que ccomptes.fr).",
        verified=False, unverified_reason="Site injoignable par curl ; chiffre repris d'une recherche web.",
        feeds="Bloc zone franc.", figure="Garantie de change BEAC : 72,3 M€ en 2022.",
        montant="72,3 M€", annee="2022", nature="garantie appelée (indemnisation de change)", mesure="dépense constatée", fiabilite="non vérifié"))
    out.append(S(
        "bdf-zone-franc", "Banque de France, rapport annuel de la zone franc", ["intl"],
        "https://www.banque-france.fr/fr/publications-et-statistiques/publications/la-zone-franc",
        "Situation monétaire des zones UEMOA, CEMAC et Comores, réserves et comptes.",
        fmt="PDF", licence="Licence Ouverte", ease=3, test="200, 366 Ko.", feeds="Bloc zone franc.",
        nature="information", fiabilite="partiel", unverified_reason="Pas de montant de transfert extrait."))
    out.append(S(
        "an-qe-comores", "Assemblée nationale, question écrite 16-1120 : aide aux Comores", ["apd"],
        "https://questions.assemblee-nationale.fr/q16/16-1120QE.htm",
        "Plan de développement France-Comores, lien avec Mayotte et la migration.",
        fmt="HTML", licence=AN, ease=3, test="200.", feeds="Fiche Comores.",
        figure="Plan de développement France-Comores : 150 M€ sur 2019-2022 (repris de la recherche).",
        montant="150 M€", annee="2019-2022", nature="dons", mesure="engagement pluriannuel", par_pays="oui",
        fiabilite="partiel", unverified_reason="Montant non relu dans la page."))
    out.append(S(
        "eprs-ue-tunisie", "Parlement européen (EPRS), protocole d'accord UE-Tunisie", ["ue", "intl"],
        "https://www.europarl.europa.eu/thinktank/fr/document/EPRS_ATA(2023)751467",
        "Accord migratoire UE-Tunisie de 2023 : argent européen, pas français (la France y contribue via le budget de l'UE).",
        fmt="PDF", licence="Réutilisation autorisée avec mention", ease=1, test="403 (blocage du site).",
        verified=False, unverified_reason="Page refusée à curl ; chiffre repris d'une recherche web.",
        feeds="Bloc UE.", figure="105 M€ pour la migration (argent de l'UE).", montant="105 M€", annee="2023",
        nature="dons UE", mesure="engagement", par_pays="oui", fiabilite="non vérifié"))
    out.append(S(
        "consilium-fep", "Conseil de l'UE, Facilité européenne pour la paix", ["defense", "ue"],
        "https://www.consilium.europa.eu/fr/policies/european-peace-facility/",
        "Fonds hors budget de l'UE, financé par les États selon leur RNB, qui rembourse notamment des armes livrées à l'Ukraine.",
        fmt="HTML", licence="Réutilisation autorisée avec mention", ease=1, test="403 (blocage du site).",
        verified=False, unverified_reason="Page refusée à curl.", feeds="Blocs Ukraine et UE.",
        nature="contribution", mesure="engagement", fiabilite="non vérifié"))
    out.append(S(
        "oif-budget-2026", "Organisation internationale de la Francophonie, ouverture de crédits 2026", ["oi"],
        "https://www.francophonie.org/sites/default/files/2025-12/CMF46_resolution_ouverture_credits_2026.pdf",
        "Contributions statutaires des États membres à l'OIF.",
        fmt="PDF", licence="Non précisée", ease=2, test="200, PDF de 188 Ko, ligne France relue.",
        feeds="Bloc organisations internationales.", figure="Contribution statutaire de la France : 15 594 287 € (montant 2026).",
        montant="15,6 M€", annee="2026", nature="contribution obligatoire", mesure="contribution appelée"))
    out.append(S(
        "cnes-rapport-2025", "CNES, rapport annuel 2025 (contribution à l'ESA)", ["oi"],
        "https://cnes.fr/sites/default/files/2026-10/rapport-annuel-cnes-2025.pdf",
        "Souscriptions françaises à l'Agence spatiale européenne (organisation internationale, retours industriels en France).",
        fmt="PDF", licence="Non précisée", ease=2, test="200, PDF de 16 Mo.",
        feeds="Bloc organisations internationales.", figure="Souscription de 3,7 Md€ à l'ESA pour 2026-2028 (repris de la recherche).",
        montant="3,7 Md€", annee="2026-2028", nature="contribution (avec retour industriel)", mesure="engagement pluriannuel",
        fiabilite="partiel", unverified_reason="Montant non relu dans le PDF. L'ESA n'est pas de l'aide : la plupart de l'argent revient en contrats en France."))
    return out


def all_sources():
    return sources() + sources_b()
