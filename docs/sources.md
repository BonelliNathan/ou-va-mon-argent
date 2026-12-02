# Sources, fiche par fiche

Inventaire établi le 2 décembre 2026 (Europe/Paris). Chaque entrée reprend le lien testé, le périmètre, l'API, un exemple d'appel quand il a été lancé, le format, la licence, l'historique, la facilité de récupération (1 = PDF ou accès restreint, 5 = API ouverte sans clé) et les limites connues.

58 sources, réparties en 13 postes de dépense. Quand un test a échoué (403, TLS, 500) ou qu'un chiffre n'a pas été relu dans le document, c'est écrit.

## OCDE, flux d'aide par pays receveur (DAC2A)

- **URL :** https://sdmx.oecd.org/public/rest/dataflow/OECD.DCD.FSD
- **Poste(s) :** Aide publique au développement
- **Périmètre :** Tous les donateurs et receveurs : APD nette, brute, dons, prêts, remboursements, coopération technique, humanitaire, part multilatérale imputée.
- **API :** oui. SDMX REST, sans clé. Jeu DSD_DAC2@DF_DAC2A, version 1.7. Dimensions : DONOR, RECIPIENT, MEASURE, UNIT_MEASURE, PRICE_BASE.
- **Exemple d'appel :**

```bash
curl -sS "https://sdmx.oecd.org/public/rest/data/OECD.DCD.FSD,DSD_DAC2@DF_DAC2A,1.7/FRA.CHN..USD.V?startPeriod=2015&endPeriod=2025&format=csvfilewithlabels"
```

- **Format :** CSV, JSON, XML
- **Licence :** Conditions d'utilisation de l'OCDE, à lire avant réutilisation
- **Historique :** Testé de 2015 à 2025
- **Mise à jour :** Données préliminaires en avril, détaillées en fin d'année (détail 2025 attendu en décembre 2026)
- **Facilité de récupération :** 4/5
- **Test du 2 décembre 2026 :** 200. CSV reçu : France vers Chine 2015-2020, totaux France 2019, 2020, 2023, 2024.
- **Chiffre récent :** APD France 2025 (préliminaire) : 14,533 Md$ US, 0,42 % du RNB, −10,9 % en volume. APD nette 2024 : 15 074 M$.
- **Alimente quelle partie du site :** Carte mondiale de l'APD, fiche Chine, parts par pays receveur.
- **Limites :** Voir le test et le périmètre ci-dessus.

## OCDE, projet par projet (CRS)

- **URL :** https://sdmx.oecd.org/public/rest/dataflow/OECD.DCD.FSD/DSD_CRS@DF_CRS/1.7
- **Poste(s) :** Aide publique au développement
- **Périmètre :** Chaque activité d'aide : secteur, type d'aide (dont bourses et coûts d'étudiants), canal, receveur.
- **API :** oui. Dataflow listé (DSD_CRS@DF_CRS 1.7). L'appel de données a échoué (HTTP 500). Explorateur : https://data-explorer.oecd.org/ (200).
- **Exemple d'appel :**

```bash
curl -sS "https://sdmx.oecd.org/public/rest/data/OECD.DCD.FSD,DSD_CRS@DF_CRS,1.7/FRA.CHN.1000.100._T._T.D.V?startPeriod=2018&endPeriod=2024&format=csvfilewithlabels"
```

- **Format :** CSV (explorateur, fichiers en masse)
- **Licence :** Conditions d'utilisation de l'OCDE, à lire
- **Historique :** Non testé (données inaccessibles par l'API le 2 décembre 2026)
- **Mise à jour :** Comme le CAD, annuel
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** Structure 200 ; six clés de données essayées : HTTP 500. Le flux est annoté « non production ».
- **Non vérifié :** API de données en échec (HTTP 500) ; le détail par projet n'a pas pu être lu.
- **Alimente quelle partie du site :** Détail de la nature de l'aide (écolage, prêts, dons) une fois l'accès rétabli.
- **Limites :** API de données en échec (HTTP 500) ; le détail par projet n'a pas pu être lu.

## AFD, données ouvertes

- **URL :** https://opendata.afd.fr/api/explore/v2.1/catalog/datasets
- **Poste(s) :** Aide publique au développement
- **Périmètre :** Projets et financements de l'Agence française de développement, par pays, y compris les lignes de prêts aux conditions du marché.
- **API :** oui. Opendatasoft Explore v2.1, sans clé. 23 jeux, dont les-projets-de-l-afd (2 374 enregistrements).
- **Exemple d'appel :**

```bash
curl -sS "https://opendata.afd.fr/api/explore/v2.1/catalog/datasets?limit=0"
```

- **Format :** CSV, JSON, XLSX
- **Licence :** À lire sur chaque jeu
- **Historique :** Le jeu les-projets-de-l-afd a été modifié le 2 décembre 2026
- **Mise à jour :** Les projets : mise à jour observée le jour du test
- **Facilité de récupération :** 5/5
- **Test du 2 décembre 2026 :** 200. 23 jeux. Filtre Chine : 18 lignes (16 prêts d'environ 1 018 M et 2 fonds délégués de l'UE d'environ 13 M ; unité non précisée par l'API, probablement l'euro).
- **Chiffre récent :** 18 lignes Chine dans les-projets-de-l-afd au 2 décembre 2026.
- **Alimente quelle partie du site :** Fiche Chine (prêts de marché, hors APD), liste des projets par pays.
- **Limites :** Voir le test et le périmètre ci-dessus.

## IATI (transparence de l'aide)

- **URL :** https://datastore.iatistandard.org/
- **Poste(s) :** Aide publique au développement
- **Périmètre :** Activités déclarées par l'AFD et d'autres acteurs français (tableau de bord IATI, via recherche web : 4 631 activités, 154 pays). Jeu data.gouv.fr : 97 fichiers XML.
- **API :** oui. Datastore IATI, sans clé. La requête de test n'a rien renvoyé : syntaxe à revoir. d-portal.org : 200.
- **Exemple d'appel :**

```bash
curl -sS "https://datastore.iatistandard.org/search/activity?q=reporting_org_ref:FR-3&rows=0"
```

- **Format :** XML IATI
- **Licence :** Libre selon le déclarant, à vérifier
- **Historique :** Fichiers data.gouv.fr mis à jour le 24 novembre 2026
- **Mise à jour :** Mensuelle d'après la fiche data.gouv.fr
- **Facilité de récupération :** 3/5
- **Test du 2 décembre 2026 :** Datastore 200, d-portal 200 ; tableau de bord IATI : 403 robots ; les URL iatiregistry.org/publisher/afd : 404.
- **Non vérifié :** Tableau de bord IATI bloqué aux robots (403) ; la requête Datastore n'a rien renvoyé.
- **Alimente quelle partie du site :** Complément projet par projet de l'APD, hors agrégats OCDE.
- **Limites :** Tableau de bord IATI bloqué aux robots (403) ; la requête Datastore n'a rien renvoyé.

## LFI 2026 et PLF 2027, détail par mission et programme (Comptes Publics)

- **URL :** https://comptespublics.fr/donnees/budget/lfi-2026.csv
- **Poste(s) :** Aide publique au développement, Défense et Ukraine, Charge de la dette, Investissements et France 2030, Organisations internationales, Vue d'ensemble
- **Périmètre :** Crédits de paiement (CP) et autorisations d'engagement (AE) votés (LFI 2026) ou proposés (PLF 2027) par mission et programme. Source dérivée de la loi, pas le fichier officiel de la Direction du budget.
- **API :** non. Fichier CSV statique. PLF 2027 : https://comptespublics.fr/donnees/budget/plf-2027.csv. Page : https://comptespublics.fr/lois-de-finances/2026
- **Exemple d'appel :**

```bash
curl -sS -O "https://comptespublics.fr/donnees/budget/lfi-2026.csv"
```

- **Format :** CSV
- **Licence :** Non indiquée sur le fichier, à demander à l'éditeur
- **Historique :** Seulement 2026 et 2027 : les URL lfi-2024.csv et lfi-2025.csv renvoient 404
- **Mise à jour :** À chaque loi ou projet de loi de finances
- **Facilité de récupération :** 4/5
- **Test du 2 décembre 2026 :** 200, 17 Ko. Mission APD 3,57 Md€ CP (2026) / 3,17 Md€ (PLF 2027, proposé). Défense 66,48 / 73,15. Charge de la dette (P117) 58,62 / 72,37. France 2030 4,40 / 4,0. Remboursements et dégrèvements 145,6 / 144,51.
- **Chiffre récent :** LFI 2026 : mission APD 3,57 Md€ CP ; Défense 66,48 Md€ CP ; programme 117 (dette) 58,62 Md€ CP.
- **Alimente quelle partie du site :** Totaux par mission pour l'État : APD (P110, P209), Défense, dette, France 2030, contributions.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Sénat, rapport spécial Aide publique au développement, PLF 2026

- **URL :** https://www.senat.fr/fileadmin/Commissions/Finances/2025-2026/PLF_2026/NP/APD_-_PLF_2026_-_NP.pdf
- **Poste(s) :** Aide publique au développement, Organisations internationales
- **Périmètre :** Analyse de la mission APD et des contributions multilatérales, dont la Banque mondiale (AID).
- **API :** non. Aucun. Document parlementaire en PDF.
- **Format :** PDF
- **Licence :** Réutilisation des documents du Sénat, à vérifier
- **Historique :** Un rapport par projet de loi de finances
- **Mise à jour :** Annuelle, à l'automne
- **Facilité de récupération :** 1/5
- **Test du 2 décembre 2026 :** 200, PDF.
- **Chiffre récent :** 144,3 M€ à verser à l'AID en 2026 ; engagement AID-21 de 1,2 Md€ sur 2025-2027 (chiffres lus dans le rapport, à relire avant publication).
- **Alimente quelle partie du site :** Contributions à la Banque mondiale, commentaire de la mission APD.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Assemblée nationale, avis affaires étrangères sur l'APD, PLF 2026

- **URL :** https://www.assemblee-nationale.fr/dyn/17/rapports/cion_afetr/l17b1990-tiii_rapport-avis.pdf
- **Poste(s) :** Aide publique au développement
- **Périmètre :** Avis de la commission des affaires étrangères sur l'aide publique au développement.
- **API :** non. Aucun. PDF.
- **Format :** PDF
- **Licence :** Réutilisation des documents de l'Assemblée, à vérifier
- **Historique :** Un avis par projet de loi de finances
- **Mise à jour :** Annuelle
- **Facilité de récupération :** 1/5
- **Test du 2 décembre 2026 :** 200, PDF.
- **Alimente quelle partie du site :** Contexte et débat parlementaire sur l'APD.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Sénat, question écrite sur l'AFD et la Chine

- **URL :** https://www.senat.fr/questions/base/2024/qSEQ241000408.html
- **Poste(s) :** Aide publique au développement
- **Périmètre :** Réponse officielle du gouvernement sur le partenariat de l'AFD avec la Chine : Proparco, prêts, comptage en APD.
- **API :** non. Pas d'API testée sur cette page. Les données ouvertes du Sénat sont sur https://data.senat.fr/ (200).
- **Format :** HTML
- **Licence :** Réutilisation des documents du Sénat, à vérifier
- **Historique :** Les questions écrites existent depuis les années 1980 (durée non vérifiée ici)
- **Mise à jour :** Au fil des questions et réponses
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 200.
- **Chiffre récent :** Proparco : 140 M€ au secteur privé chinois de 2018 à 2023 ; la Chine n'est plus comptée en APD depuis 2021 (réponse 2024).
- **Alimente quelle partie du site :** Fiche Chine (Proparco, sortie du champ de l'APD depuis 2021).
- **Limites :** Voir le test et le périmètre ci-dessus.

## Légifrance, loi de finances (prélèvement sur recettes UE, LPM, quote-part FMI)

- **URL :** https://www.legifrance.gouv.fr/
- **Poste(s) :** Budget de l'Union européenne, Défense et Ukraine, Organisations internationales
- **Périmètre :** Textes votés : article 143 de la loi n° 2026-103 (PSR-UE), loi de programmation militaire, article 159 de la loi n° 2025-127 (quote-part FMI).
- **API :** oui. API Légifrance via PISTE (https://piste.gouv.fr/, 200), OAuth, compte requis.
- **Exemple d'appel :**

```bash
curl -sS -o /dev/null -w "%{http_code}" "https://www.legifrance.gouv.fr/"
```

- **Format :** HTML, PDF
- **Licence :** Licence Ouverte (non vérifiée sur la page, 403 robots)
- **Historique :** Lois depuis 1945 (non vérifié)
- **Mise à jour :** À chaque publication au Journal officiel
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 403 robots sur les liens profonds et sur l'accueil. PISTE : 200. Les montants ci-dessous viennent de la recherche web, à relire sur Légifrance.
- **Non vérifié :** Légifrance refuse les outils automatiques (403). Chiffres relevés par la recherche web, non rouverts.
- **Chiffre récent :** PSR-UE 2026 voté : 28 439 880 549 €. Quote-part FMI portée de 20 155,1 à 30 232,7 millions de DTS (à vérifier). LPM : relèvement annoncé par la loi n° 2026-791, à vérifier.
- **Alimente quelle partie du site :** Montants votés du PSR-UE, enveloppes de la LPM, quote-part FMI.
- **Limites :** Légifrance refuse les outils automatiques (403). Chiffres relevés par la recherche web, non rouverts.

## Commission européenne, Financial Transparency System

- **URL :** https://ec.europa.eu/budget/financial-transparency-system/
- **Poste(s) :** Budget de l'Union européenne
- **Périmètre :** Bénéficiaires directs des fonds gérés par la Commission, par pays et par programme.
- **API :** non. Exports sur le site, non testés. Une URL de téléchargement devinée a renvoyé 404.
- **Format :** Exports sur le site, non testés
- **Licence :** Licence européenne, à lire
- **Historique :** Non vérifié
- **Mise à jour :** Non vérifiée
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 200 sur la page d'accueil.
- **Non vérifié :** Aucun fichier d'export n'a été téléchargé ; l'URL de téléchargement devinée renvoie 404.
- **Alimente quelle partie du site :** Retours de l'UE par bénéficiaire, pour le solde net France.
- **Limites :** Aucun fichier d'export n'a été téléchargé ; l'URL de téléchargement devinée renvoie 404.

## Commission européenne, dépenses et recettes 2021-2027

- **URL :** https://commission.europa.eu/strategy-and-policy/eu-budget/long-term-eu-budget/2021-2027/spending-and-revenue_en
- **Poste(s) :** Budget de l'Union européenne
- **Périmètre :** Contributions et retours par État membre, cadre financier 2021-2027.
- **API :** non. Aucun test d'API.
- **Format :** Non vérifié
- **Licence :** À lire sur le site de la Commission
- **Historique :** Cadre 2021-2027
- **Mise à jour :** Annuelle
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 429 : limitation de débit, page non lue.
- **Non vérifié :** La page a renvoyé 429, elle n'a pas été lue.
- **Alimente quelle partie du site :** Solde net de la France vis-à-vis du budget de l'UE.
- **Limites :** La page a renvoyé 429, elle n'a pas été lue.

## Sénat, note Action extérieure de l'État, PLF 2026

- **URL :** https://www.senat.fr/fileadmin/cru-1762483659/Commissions/Finances/2025-2026/PLF_2026/NP/AEE_NP_PLF_2026.pdf
- **Poste(s) :** Budget de l'Union européenne, Organisations internationales
- **Périmètre :** Programme 105 : contributions de la France aux organisations internationales, dont l'ONU et les opérations de maintien de la paix.
- **API :** non. Aucun. PDF.
- **Format :** PDF
- **Licence :** Réutilisation des documents du Sénat, à vérifier
- **Historique :** Un rapport par projet de loi de finances
- **Mise à jour :** Annuelle
- **Facilité de récupération :** 1/5
- **Test du 2 décembre 2026 :** 200, PDF.
- **Chiffre récent :** Action 4 du programme 105 en 2026 : 602,9 M€, dont 205,4 M€ d'opérations de paix et 397,5 M€ de contributions (277 M€ ONU et agences). À relire dans le PDF avant publication.
- **Alimente quelle partie du site :** Fiche organisations internationales, contributions obligatoires.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Chiffres publics (source secondaire)

- **URL :** https://chiffrespublics.fr/debats/aide-a-l-ukraine/
- **Poste(s) :** Budget de l'Union européenne, Défense et Ukraine
- **Périmètre :** Synthèses journalistiques citant des sources officielles : aide à l'Ukraine, retours de l'UE. Ne jamais utiliser seule.
- **API :** non. Aucun.
- **Format :** HTML
- **Licence :** Source secondaire, à citer comme telle
- **Historique :** Non vérifié
- **Mise à jour :** Au fil des dossiers
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 200.
- **Chiffre récent :** Retours UE environ 16,5 Md€ dont PAC environ 9,5 Md€, solde net 2026 environ −7,9 Md€ (à recouper). Ukraine : fourchette 6,2 à 27,2 Md€ selon le périmètre.
- **Alimente quelle partie du site :** Repères et fourchettes, toujours recoupés avec une source primaire.
- **Limites :** Voir le test et le périmètre ci-dessus.

## SIPRI, dépenses militaires

- **URL :** https://www.sipri.org/databases/milex
- **Poste(s) :** Défense et Ukraine
- **Périmètre :** Dépenses militaires par pays, comparables entre eux.
- **API :** non. Fichier XLSX annoncé ; le téléchargement direct a échoué en TLS depuis la boîte. Fiche PDF d'avril 2026 : https://www.sipri.org/sites/default/files/2026-04/2604_milex_2025.pdf
- **Exemple d'appel :**

```bash
curl -sS -O "https://www.sipri.org/sites/default/files/2026-04/2604_milex_2025.pdf"
```

- **Format :** XLSX, PDF
- **Licence :** Citer le SIPRI ; conditions à lire
- **Historique :** Séries longues (durée non vérifiée)
- **Mise à jour :** Annuelle, fiche en avril
- **Facilité de récupération :** 3/5
- **Test du 2 décembre 2026 :** Page 200. PDF 200 (731 Ko) : France 68,0 Md$ US en 2025, 2,0 % du PIB, +1,5 %.
- **Chiffre récent :** France 2025 : 68,0 Md$ US, 2,0 % du PIB (SIPRI, avril 2026).
- **Alimente quelle partie du site :** Comparaison internationale des dépenses de défense.
- **Limites :** Voir le test et le périmètre ci-dessus.

## OTAN, dépenses de défense

- **URL :** https://www.nato.int/content/dam/nato/webready/documents/finance/def-exp-2025-en.pdf
- **Poste(s) :** Défense et Ukraine, Organisations internationales
- **Périmètre :** Dépenses selon la définition OTAN, par Allié. Page d'accompagnement : https://www.nato.int/cps/en/natohq/topics_67655.htm (200).
- **API :** non. Aucun.
- **Format :** PDF
- **Licence :** À lire sur le site de l'OTAN
- **Historique :** Un rapport par an
- **Mise à jour :** Annuelle
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 200 (la taille du PDF n'a pas été lue par curl).
- **Non vérifié :** Le PDF a répondu 200 mais sa taille n'a pas été lue ; le chiffre 2025 vient de la recherche web.
- **Chiffre récent :** France 2025e : 61 780 M€, 2,05 % du PIB (à relire dans le PDF).
- **Alimente quelle partie du site :** Comparaison OTAN, objectif de 2 % du PIB.
- **Limites :** Le PDF a répondu 200 mais sa taille n'a pas été lue ; le chiffre 2025 vient de la recherche web.

## Cour des comptes, Budget de l'État en 2025, mission Défense

- **URL :** https://program-evaluation.ccomptes.fr/sites/default/files/2026-04/NEB-2026-Defense.pdf
- **Poste(s) :** Défense et Ukraine
- **Périmètre :** Exécution 2025 de la mission Défense : crédits hors pensions, surcoûts des opérations extérieures et missions intérieures, soutien à l'Ukraine, flanc OTAN.
- **API :** non. Aucun. PDF.
- **Format :** PDF
- **Licence :** Réutilisation des publications de la Cour, à vérifier
- **Historique :** Un rapport par exercice, en avril
- **Mise à jour :** Annuelle
- **Facilité de récupération :** 1/5
- **Test du 2 décembre 2026 :** Échec TLS depuis la boîte. L'accueil https://www.ccomptes.fr/ répond 200.
- **Non vérifié :** Connexion sécurisée impossible depuis la boîte. Chiffres relevés par la recherche web, PDF non ouvert.
- **Chiffre récent :** 50,5 Md€ de CP hors pensions en 2025 ; OPEX-MISSINT 954,1 M€ (1 212,3 M€ en 2024) ; Ukraine 593 M€ ; flanc OTAN 342 M€ (à relire).
- **Alimente quelle partie du site :** Exécution réelle de la défense, OPEX, Ukraine au sens budgétaire.
- **Limites :** Connexion sécurisée impossible depuis la boîte. Chiffres relevés par la recherche web, PDF non ouvert.

## Eurostat, dépenses des administrations publiques par fonction (COFOG)

- **URL :** https://ec.europa.eu/eurostat/databrowser/view/gov_10a_exp/default/table?lang=fr
- **Poste(s) :** Défense et Ukraine, Santé, Sécu, hôpitaux, Vue d'ensemble
- **Périmètre :** Dépenses des APU par fonction (COFOG), comparables en Europe. Défense = GF02, santé = GF07.
- **API :** oui. JSON-stat, sans clé. Jeu gov_10a_exp.
- **Exemple d'appel :**

```bash
curl -sS "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_exp?format=JSON&lang=EN&geo=FR&unit=MIO_EUR&sector=S13&na_item=TE&cofog99=GF02&time=2023&time=2024"
```

- **Format :** JSON, CSV
- **Licence :** Réutilisation libre avec mention de la source
- **Historique :** Séries longues, à préciser par téléchargement
- **Mise à jour :** Jeu mis à jour le 21 octobre 2026
- **Facilité de récupération :** 4/5
- **Test du 2 décembre 2026 :** 200. France, fonction défense : 51 179,8 M€ en 2023 et 54 199,0 M€ en 2024. La fonction santé (GF07) n'a pas été relue dans le même appel.
- **Chiffre récent :** Défense (COFOG GF02) France 2024 : 54 199,0 M€.
- **Alimente quelle partie du site :** Vue d'ensemble APU, comparaison européenne, total défense au sens des comptes nationaux.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Kiel Institute, Ukraine Support Tracker

- **URL :** https://www.ifw-kiel.de/topics/war-against-ukraine/ukraine-support-tracker/
- **Poste(s) :** Défense et Ukraine
- **Périmètre :** Aides à l'Ukraine par donateur : militaire, financière, humanitaire, selon une méthode unique.
- **API :** non. Fichier XLSX à télécharger. Une URL de fichier devinée a renvoyé 404.
- **Format :** XLSX (lien de téléchargement à prendre sur la page)
- **Licence :** À lire sur le site de l'IfW Kiel
- **Historique :** Depuis février 2022
- **Mise à jour :** Plusieurs fois par an
- **Facilité de récupération :** 3/5
- **Test du 2 décembre 2026 :** 200 sur la page.
- **Chiffre récent :** France jusqu'à août 2026 : 6,23 Md€ militaire, 7,91 Md€ bilatéral (chiffres de la page, à relire).
- **Alimente quelle partie du site :** Fiche Ukraine, comparaison internationale.
- **Limites :** Voir le test et le périmètre ci-dessus.

## DREES, Les dépenses de santé en 2025

- **URL :** https://drees.solidarites-sante.gouv.fr/sites/default/files/2026-09/Les%20d%C3%A9penses%20de%20sant%C3%A9%20en%202025_0.pdf
- **Poste(s) :** Santé, Sécu, hôpitaux
- **Périmètre :** Comptes de la santé : qui paie quoi (Sécurité sociale, complémentaires, ménages).
- **API :** non. PDF. Les séries sont aussi sur data.drees.
- **Format :** PDF
- **Licence :** À lire sur le site de la DREES
- **Historique :** Séries annuelles depuis 1950 (non vérifié)
- **Mise à jour :** Publication annuelle, ici en septembre
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 200, PDF.
- **Chiffre récent :** Dépense courante de santé au sens international 2025 : 353,2 Md€ (11,8 % du PIB), dont 256,5 Md€ de consommation de soins et biens médicaux.
- **Alimente quelle partie du site :** Total de la dépense de santé, part des financeurs.
- **Limites :** Voir le test et le périmètre ci-dessus.

## data.drees, catalogue statistique de la santé

- **URL :** https://data.drees.solidarites-sante.gouv.fr/pages/accueil/
- **Poste(s) :** Santé, Sécu, hôpitaux
- **Périmètre :** 265 jeux : établissements, personnels, dépenses de santé.
- **API :** oui. Opendatasoft Explore v2.1, sans clé.
- **Exemple d'appel :**

```bash
curl -sS "https://data.drees.solidarites-sante.gouv.fr/api/explore/v2.1/catalog/datasets?limit=0"
```

- **Format :** CSV, JSON, XLSX
- **Licence :** Licence par jeu, souvent Licence Ouverte
- **Historique :** Variable selon le jeu
- **Mise à jour :** Variable selon le jeu
- **Facilité de récupération :** 5/5
- **Test du 2 décembre 2026 :** 200. Catalogue accessible.
- **Alimente quelle partie du site :** Séries détaillées de la santé, complément du PDF DREES.
- **Limites :** Voir le test et le périmètre ci-dessus.

## data.ameli, dépenses d'assurance maladie

- **URL :** https://data.ameli.fr/api/explore/v2.1/catalog/datasets/depenses/records?limit=1
- **Poste(s) :** Santé, Sécu, hôpitaux
- **Périmètre :** Dépenses remboursées par pathologie et par poste. 51 jeux au catalogue. La page d'accueil a renvoyé 404 ; l'API fonctionne.
- **API :** oui. Opendatasoft Explore v2.1, sans clé.
- **Exemple d'appel :**

```bash
curl -sS "https://data.ameli.fr/api/explore/v2.1/catalog/datasets/depenses/records?limit=1"
```

- **Format :** CSV, JSON
- **Licence :** ODbL
- **Historique :** À partir de 2021 dans l'exemple lu
- **Mise à jour :** Non vérifiée précisément
- **Facilité de récupération :** 5/5
- **Test du 2 décembre 2026 :** 200 : 24 800 enregistrements. Exemple : 3,66 Md€ remboursés en 2021 pour une catégorie d'affections de longue durée.
- **Alimente quelle partie du site :** Détail des dépenses d'assurance maladie par pathologie.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Sécurité sociale, annexes des lois de financement

- **URL :** https://www.securite-sociale.fr/
- **Poste(s) :** Santé, Sécu, hôpitaux
- **Périmètre :** ONDAM, comptes des régimes, rapports à la commission des comptes.
- **API :** non. Non testé.
- **Format :** PDF, tableaux (non vérifiés en détail)
- **Licence :** À lire
- **Historique :** Annuel
- **Mise à jour :** Annuelle, et au fil des LFSS
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 200 sur l'accueil. Une URL profonde devinée a renvoyé 404.
- **Non vérifié :** Les annexes chiffrées n'ont pas été téléchargées ; seule la page d'accueil a été ouverte.
- **Chiffre récent :** ONDAM 2026 : 274,4 Md€ (loi n° 2025-1403) ; PLFSS 2027 le rectifie à 273,3 Md€ (chiffres de recherche web, à relire dans la loi).
- **Alimente quelle partie du site :** ONDAM voté et exécuté, comptes des régimes.
- **Limites :** Les annexes chiffrées n'ont pas été téléchargées ; seule la page d'accueil a été ouverte.

## Cour des comptes, application des lois de financement de la Sécu 2025

- **URL :** https://program-evaluation.ccomptes.fr/sites/default/files/2025-05/20250526-RALFSS-2025-Execution-Ondam.pdf
- **Poste(s) :** Santé, Sécu, hôpitaux
- **Périmètre :** Exécution de l'ONDAM et investissement hospitalier du Ségur.
- **API :** non. Aucun. PDF.
- **Format :** PDF
- **Licence :** Réutilisation des publications de la Cour, à vérifier
- **Historique :** Annuel, en mai
- **Mise à jour :** Annuelle
- **Facilité de récupération :** 1/5
- **Test du 2 décembre 2026 :** Échec TLS depuis la boîte.
- **Non vérifié :** PDF non ouvert (TLS). Chiffres du Ségur relevés par la recherche web.
- **Chiffre récent :** Ségur : 6,5 Md€ d'aide, 3,3 Md€ décaissés de 2021 à 2024 (à relire).
- **Alimente quelle partie du site :** Investissements hospitaliers, exécution de l'ONDAM.
- **Limites :** PDF non ouvert (TLS). Chiffres du Ségur relevés par la recherche web.

## ATIH et ScanSanté

- **URL :** https://www.atih.sante.fr/
- **Poste(s) :** Santé, Sécu, hôpitaux
- **Périmètre :** Activité et financement des hôpitaux, par établissement.
- **API :** non. Non testé.
- **Format :** Tableaux en ligne ; formats non vérifiés
- **Licence :** Non vérifiée
- **Historique :** Non vérifié
- **Mise à jour :** Non vérifiée
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** ATIH : 200. ScanSanté : 403 robots. La page open-data de l'ATIH a renvoyé 404.
- **Non vérifié :** ScanSanté bloqué aux robots ; pas de jeu open data trouvé à l'URL essayée.
- **Alimente quelle partie du site :** Détail hospitalier par établissement, une fois les fichiers récupérés à la main.
- **Limites :** ScanSanté bloqué aux robots ; pas de jeu open data trouvé à l'URL essayée.

## ANAP et Hospidiag

- **URL :** https://www.anap.fr/
- **Poste(s) :** Santé, Sécu, hôpitaux
- **Périmètre :** Indicateurs de gestion des établissements de santé.
- **API :** non. Non testé.
- **Format :** Non vérifié
- **Licence :** Non vérifiée
- **Historique :** Non vérifié
- **Mise à jour :** Non vérifiée
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** ANAP : 200. Hospidiag : 403 robots.
- **Non vérifié :** Hospidiag bloqué aux robots ; aucun fichier n'a été téléchargé.
- **Alimente quelle partie du site :** Indicateurs de gestion hospitalière, en complément de l'ATIH.
- **Limites :** Hospidiag bloqué aux robots ; aucun fichier n'a été téléchargé.

## Données essentielles de la commande publique (DECP)

- **URL :** https://www.data.gouv.fr/datasets/donnees-essentielles-de-la-commande-publique-fichiers-consolides
- **Poste(s) :** Achats publics
- **Périmètre :** Marchés publics et concessions : acheteur, titulaire (SIRET), objet, code CPV, montant, durée, lieu.
- **API :** oui. API data.gouv.fr, sans clé. Fichier consolidé decp-global.json, 1,06 Go. Mise à jour quotidienne.
- **Exemple d'appel :**

```bash
curl -sS "https://www.data.gouv.fr/api/1/datasets/donnees-essentielles-de-la-commande-publique-fichiers-consolides/"
```

- **Format :** JSON, CSV, Parquet
- **Licence :** À lire sur la fiche (souvent Licence Ouverte)
- **Historique :** Depuis 2019 environ (non vérifié)
- **Mise à jour :** Quotidienne
- **Facilité de récupération :** 3/5
- **Test du 2 décembre 2026 :** 200. Lecture des premiers octets d'un fichier mensuel : marché de 31 000 €, avec SIRET de l'acheteur et du titulaire.
- **Chiffre récent :** Fichier consolidé de 1,06 Go au moment du test.
- **Alimente quelle partie du site :** Qui vend quoi à l'État et aux collectivités, par fournisseur.
- **Limites :** Voir le test et le périmètre ci-dessus.

## decp.info, moteur de recherche sur les DECP

- **URL :** https://decp.info/
- **Poste(s) :** Achats publics
- **Périmètre :** Interface de recherche sur les données essentielles de la commande publique.
- **API :** non. Non vérifié.
- **Format :** HTML
- **Licence :** Réutilisation des DECP, à confirmer
- **Historique :** Suit les DECP
- **Mise à jour :** Suit les DECP
- **Facilité de récupération :** 3/5
- **Test du 2 décembre 2026 :** 200.
- **Alimente quelle partie du site :** Exploration manuelle des marchés, complément du fichier brut.
- **Limites :** Voir le test et le périmètre ci-dessus.

## BOAMP, avis de marchés publics

- **URL :** https://boamp-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/boamp/records?limit=0
- **Poste(s) :** Achats publics
- **Périmètre :** Avis d'appels d'offres et d'attribution publiés en France, depuis 2015. La page données-ouvertes du BOAMP a renvoyé 404 ; l'API Opendatasoft fonctionne.
- **API :** oui. Opendatasoft Explore v2.1, sans clé.
- **Exemple d'appel :**

```bash
curl -sS "https://boamp-datadila.opendatasoft.com/api/explore/v2.1/catalog/datasets/boamp/records?limit=0"
```

- **Format :** CSV, JSON
- **Licence :** À lire sur le jeu
- **Historique :** Depuis 2015
- **Mise à jour :** Quotidienne
- **Facilité de récupération :** 5/5
- **Test du 2 décembre 2026 :** 200 : 1 732 425 avis.
- **Chiffre récent :** 1 732 425 avis depuis 2015.
- **Alimente quelle partie du site :** Avis de marchés, à croiser avec les DECP (attributions).
- **Limites :** Voir le test et le périmètre ci-dessus.

## TED, avis européens de marchés

- **URL :** https://docs.ted.europa.eu/api/latest/index.html
- **Poste(s) :** Achats publics
- **Périmètre :** Avis européens, tous pays, filtrable sur l'acheteur français. Portail : https://ted.europa.eu/en/ (200).
- **API :** oui. POST https://api.ted.europa.eu/v3/notices/search, sans clé pour la recherche.
- **Exemple d'appel :**

```bash
curl -sS -X POST https://api.ted.europa.eu/v3/notices/search -H 'Content-Type: application/json' -d '{"query":"buyer-country=FRA","fields":["notice-title"],"limit":1}'
```

- **Format :** JSON
- **Licence :** Réutilisation libre (non vérifiée en détail)
- **Historique :** Depuis 2015 environ (non vérifié)
- **Mise à jour :** Continue
- **Facilité de récupération :** 4/5
- **Test du 2 décembre 2026 :** Documentation 200. POST avec buyer-country=FRA : 200, 952 156 avis.
- **Chiffre récent :** 952 156 avis d'acheteurs français.
- **Alimente quelle partie du site :** Marchés européens des acheteurs français, complément du BOAMP.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Observatoire économique de la commande publique

- **URL :** https://www.economie.gouv.fr/daj/observatoire-economique-commande-publique
- **Poste(s) :** Achats publics
- **Périmètre :** Statistiques et rapport annuel sur le poids des marchés publics.
- **API :** non. Aucun.
- **Format :** PDF, XLSX (non vérifiés)
- **Licence :** Non vérifiée
- **Historique :** Annuel
- **Mise à jour :** Annuelle
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 403 robots.
- **Non vérifié :** Page bloquée aux robots (403) ; aucun rapport n'a été téléchargé.
- **Alimente quelle partie du site :** Chiffres agrégés du poids de la commande publique.
- **Limites :** Page bloquée aux robots (403) ; aucun rapport n'a été téléchargé.

## Jaune « Effort financier de l'État en faveur des associations », PLF 2027

- **URL :** https://www.assemblee-nationale.fr/dyn/contenu/visualisation/1129753/file/14-Jaune%202027%20-%20Effort%20financier%20de%20l%27Etat%20en%20faveur%20des%20associations.pdf
- **Poste(s) :** Subventions aux associations
- **Périmètre :** Flux de l'État vers les associations, par programme. Un « jaune » est une annexe du projet de loi de finances.
- **API :** non. Aucun. PDF.
- **Format :** PDF
- **Licence :** Réutilisation des documents de l'Assemblée, à vérifier
- **Historique :** Annuel, avec le projet de loi de finances
- **Mise à jour :** Annuelle, à l'automne
- **Facilité de récupération :** 1/5
- **Test du 2 décembre 2026 :** 200, PDF (1,3 Mo).
- **Chiffre récent :** 8,947 Md€ de subventions en 2025 (94 808 versements) ; 10,504 Md€ tous flux confondus.
- **Alimente quelle partie du site :** Total des subventions aux associations, détail par programme.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Jaune associations, données ouvertes (PLF 2025)

- **URL :** https://data.economie.gouv.fr/explore/assets/plf25-donnees-de-l-annexe-jaune-effort-financier-de-l-etat-en-faveur-des-associations/
- **Poste(s) :** Subventions aux associations
- **Périmètre :** Lignes du jaune PLF 2025 en tableau. L'édition 2027 n'a pas été retrouvée en open data.
- **API :** oui. Opendatasoft, sans clé, sur data.economie.gouv.fr.
- **Exemple d'appel :**

```bash
curl -sS "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets?limit=5&where=search(title,%22associations%22)"
```

- **Format :** CSV, JSON
- **Licence :** Licence Ouverte
- **Historique :** Édition PLF 2025
- **Mise à jour :** Annuelle, quand le jeu est publié
- **Facilité de récupération :** 4/5
- **Test du 2 décembre 2026 :** 200.
- **Alimente quelle partie du site :** Tableau réutilisable des subventions, en attendant l'édition 2027.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Comptes Publics, article sur les 10,5 Md€ versés aux associations

- **URL :** https://comptespublics.fr/articles/associations-10-5-milliards-verses-par-l-etat
- **Poste(s) :** Subventions aux associations
- **Périmètre :** Lecture journalistique du jaune associations. Source secondaire.
- **API :** non. Aucun.
- **Format :** HTML
- **Licence :** Source secondaire
- **Historique :** PLF 2027
- **Mise à jour :** Ponctuel
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 200.
- **Alimente quelle partie du site :** Repère de lecture, à recouper avec le PDF du jaune.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Data.Subvention, subventions versées par association

- **URL :** https://datasubvention.beta.gouv.fr/
- **Poste(s) :** Subventions aux associations
- **Périmètre :** Demandes depuis 2018 et paiements Chorus, par SIRET, SIREN ou RNA. Documentation API Entreprise disponible (200).
- **API :** oui. API Entreprise, accès réservé aux administrations, jeton obligatoire.
- **Format :** JSON
- **Licence :** Accès restreint
- **Historique :** Depuis 2018
- **Mise à jour :** Suit Chorus
- **Facilité de récupération :** 1/5
- **Test du 2 décembre 2026 :** Site 200, documentation 200. Appel de données impossible sans jeton.
- **Non vérifié :** API réservée aux administrations ; aucun enregistrement n'a pu être lu.
- **Alimente quelle partie du site :** Détail par association, inaccessible au site grand public sans ouverture des données.
- **Limites :** API réservée aux administrations ; aucun enregistrement n'a pu être lu.

## Répertoire national des associations

- **URL :** https://www.data.gouv.fr/datasets/repertoire-national-des-associations
- **Poste(s) :** Subventions aux associations
- **Périmètre :** Identité des associations, pour croiser avec les subventions.
- **API :** oui. API data.gouv.fr, sans clé en lecture.
- **Format :** CSV
- **Licence :** À lire sur la fiche
- **Historique :** Répertoire vivant
- **Mise à jour :** Régulière
- **Facilité de récupération :** 3/5
- **Test du 2 décembre 2026 :** 200.
- **Alimente quelle partie du site :** Référentiel des associations, jointure avec les subventions.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Sénat, commission d'enquête sur les aides publiques aux entreprises

- **URL :** https://www.senat.fr/rap/r24-808-1/r24-808-1.html
- **Poste(s) :** Aides aux entreprises
- **Périmètre :** Recensement et évaluation des aides. Le rapport constate un « défaut de données officielles ».
- **API :** non. Aucun. HTML et PDF.
- **Format :** HTML, PDF
- **Licence :** Réutilisation des documents du Sénat, à vérifier
- **Historique :** Rapport de 2025
- **Mise à jour :** Ponctuel
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 200.
- **Chiffre récent :** 211 Md€ au sens large en 2023, dont 108 Md€ au sens strict.
- **Alimente quelle partie du site :** Fourchette des aides aux entreprises, définition des périmètres.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Vie publique, synthèse des aides publiques aux entreprises

- **URL :** https://www.vie-publique.fr/en-bref/299624-aides-publiques-aux-entreprises-combien-selevent-elles
- **Poste(s) :** Aides aux entreprises
- **Périmètre :** Synthèse des chiffres officiels et parlementaires.
- **API :** non. Aucun.
- **Format :** HTML
- **Licence :** À lire sur vie-publique.fr
- **Historique :** Actualisé par la rédaction
- **Mise à jour :** Ponctuelle
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 200.
- **Alimente quelle partie du site :** Repère de lecture, à recouper avec le rapport du Sénat et Bercy.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Direction générale du Trésor, document sur les aides aux entreprises

- **URL :** https://www.tresor.economie.gouv.fr/Articles/54f1c35b-e6b0-4b6a-9929-1707e5c981ac/files/e0a8b1fa-faed-4809-9dc7-b06f0d1e2e0f
- **Poste(s) :** Aides aux entreprises
- **Périmètre :** Recensement de l'État, source pressentie des chiffres de Bercy pour 2024 (à confirmer en ouvrant le PDF).
- **API :** non. Aucun. PDF.
- **Format :** PDF
- **Licence :** À lire
- **Historique :** Non vérifié
- **Mise à jour :** Non vérifiée
- **Facilité de récupération :** 1/5
- **Test du 2 décembre 2026 :** 200, PDF de 2,4 Mo. Le titre exact et les tableaux n'ont pas été extraits.
- **Non vérifié :** Le PDF a été téléchargé (200) mais son contenu n'a pas été relu ici.
- **Chiffre récent :** Bercy 2024, d'après la recherche web : 59,8 Md€ (socle) et 166,1 Md€ (sens large), à relire dans le PDF.
- **Alimente quelle partie du site :** Chiffres « socle » et « sens large » de Bercy, une fois le document relu.
- **Limites :** Le PDF a été téléchargé (200) mais son contenu n'a pas été relu ici.

## Aides de minimis

- **URL :** https://data.economie.gouv.fr/explore/assets/aides_minimis/
- **Poste(s) :** Aides aux entreprises
- **Périmètre :** Petites aides individuelles aux entreprises, sous le seuil « de minimis » du droit européen.
- **API :** oui. Opendatasoft, sans clé.
- **Exemple d'appel :**

```bash
curl -sS "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/aides_minimis/records?limit=0"
```

- **Format :** CSV, JSON
- **Licence :** Licence Ouverte
- **Historique :** Non vérifié en détail
- **Mise à jour :** Non vérifiée précisément
- **Facilité de récupération :** 5/5
- **Test du 2 décembre 2026 :** 200 : 26 328 enregistrements.
- **Chiffre récent :** 26 328 enregistrements au 2 décembre 2026.
- **Alimente quelle partie du site :** Détail d'une partie seulement des aides aux entreprises, loin du total.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Voies et moyens, tome II (dépenses fiscales)

- **URL :** https://www.assemblee-nationale.fr/dyn/contenu/visualisation/1087933/file/Voies_et_moyens_Tome_2_2026.pdf
- **Poste(s) :** Niches fiscales
- **Périmètre :** Chaque niche fiscale : objectif, coût, bénéficiaires. Une niche, ou dépense fiscale, est un impôt que l'État choisit de ne pas percevoir.
- **API :** non. Aucun. PDF. Édition PLF 2026 ici.
- **Format :** PDF
- **Licence :** Réutilisation des documents de l'Assemblée, à vérifier
- **Historique :** Annuel
- **Mise à jour :** Annuelle, à l'automne
- **Facilité de récupération :** 1/5
- **Test du 2 décembre 2026 :** 200, PDF (1,6 Mo).
- **Alimente quelle partie du site :** Liste et coût des niches fiscales.
- **Limites :** Voir le test et le périmètre ci-dessus.

## FIPECO, fiche sur les dépenses fiscales

- **URL :** https://www.fipeco.fr/fiche/Les-d%C3%A9penses-fiscales
- **Poste(s) :** Niches fiscales
- **Périmètre :** Décompte, méthodes et évolutions des niches, à partir du tome II des voies et moyens. Source secondaire spécialisée.
- **API :** non. Aucun.
- **Format :** HTML
- **Licence :** Source secondaire, citer FIPECO et le PLF
- **Historique :** Mise à jour avec chaque PLF
- **Mise à jour :** Annuelle
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 200.
- **Chiffre récent :** PLF 2027 : 459 niches, dont 403 chiffrées. Coût 105,6 Md€ en 2025 (ancienne méthode) et 91,7 Md€ avec la nouvelle méthode de calcul de la TVA.
- **Alimente quelle partie du site :** Lecture des totaux et du changement de méthode TVA.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Liste des dépenses fiscales, open data PLF 2023

- **URL :** https://data.economie.gouv.fr/explore/assets/plf2023_voies_et_moyens_t2_liste_des_depenses_fiscales/
- **Poste(s) :** Niches fiscales
- **Périmètre :** Liste des niches en tableau. Les éditions suivantes n'ont pas été retrouvées en open data, seulement en PDF.
- **API :** oui. Opendatasoft, sans clé.
- **Format :** CSV, JSON
- **Licence :** Licence Ouverte
- **Historique :** Dernière modification le 10 mars 2023, donc périmé pour le chiffrage actuel
- **Mise à jour :** Plus mis à jour depuis 2023
- **Facilité de récupération :** 4/5
- **Test du 2 décembre 2026 :** 200.
- **Alimente quelle partie du site :** Structure de la liste, pas les montants 2025-2027.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Agence France Trésor, chiffres de la dette

- **URL :** https://www.aft.gouv.fr/fr/principaux-chiffres-dette
- **Poste(s) :** Charge de la dette
- **Périmètre :** Encours de la dette négociable, maturité, répartition des détenteurs, courbe des taux.
- **API :** non. Données ouvertes annoncées, non testées (page en 403).
- **Format :** Non vérifié
- **Licence :** Non vérifiée
- **Historique :** Non vérifié
- **Mise à jour :** Non vérifiée (souvent hebdomadaire ou mensuelle d'après la recherche web)
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 403 robots.
- **Non vérifié :** AFT refuse les outils automatiques (403).
- **Chiffre récent :** Encours au 30 septembre 2026 : 2 921,147 Md€ (recherche web, à relire sur le site de l'AFT).
- **Alimente quelle partie du site :** Encours et détenteurs de la dette de l'État.
- **Limites :** AFT refuse les outils automatiques (403).

## Cour des comptes, engagements financiers de l'État 2025

- **URL :** https://www.ccomptes.fr/sites/default/files/2026-04/NEB-2026-Engagements-financiers-Etat.pdf
- **Poste(s) :** Charge de la dette
- **Périmètre :** Exécution de la charge de la dette et analyse des engagements financiers.
- **API :** non. Aucun. PDF.
- **Format :** PDF
- **Licence :** Réutilisation des publications de la Cour, à vérifier
- **Historique :** Annuel, en avril
- **Mise à jour :** Annuelle
- **Facilité de récupération :** 1/5
- **Test du 2 décembre 2026 :** 200, PDF. (Contrairement à d'autres liens de la Cour, celui-ci a été servi.)
- **Alimente quelle partie du site :** Exécution de la charge de la dette, écart au voté.
- **Limites :** Voir le test et le périmètre ci-dessus.

## OFGL, comptes des collectivités locales

- **URL :** https://data.ofgl.fr/pages/accueil/
- **Poste(s) :** Collectivités et opérateurs
- **Périmètre :** Départements, régions, communes, intercommunalités, syndicats : recettes et dépenses par agrégat et par habitant. Pages testées : bases départements, régions, communes et groupements à fiscalité propre.
- **API :** oui. Opendatasoft Explore v2.1, sans clé.
- **Exemple d'appel :**

```bash
curl -sS "https://data.ofgl.fr/api/explore/v2.1/catalog/datasets/ofgl-base-departements-consolidee/records?limit=1"
```

- **Format :** CSV, JSON, XLSX
- **Licence :** Licence Ouverte v2.0
- **Historique :** Depuis 2012 pour les départements
- **Mise à jour :** Annuelle
- **Facilité de récupération :** 5/5
- **Test du 2 décembre 2026 :** 200. Base départements : 88 417 lignes (exemple : FCTVA de l'Isère en 2012). Pages régions, communes et groupements : 200. Le site www.ofgl.fr a échoué (TLS ou timeout).
- **Chiffre récent :** 88 417 lignes dans la seule base des départements.
- **Alimente quelle partie du site :** Dépenses des collectivités, par collectivité et par habitant.
- **Limites :** Voir le test et le périmètre ci-dessus.

## DGCL, finances locales

- **URL :** https://www.collectivites-locales.gouv.fr/finances-locales
- **Poste(s) :** Collectivités et opérateurs
- **Périmètre :** Dotations de l'État aux collectivités, fiscalité locale.
- **API :** non. Non testé.
- **Format :** Non vérifié en détail
- **Licence :** Non vérifiée
- **Historique :** Annuel
- **Mise à jour :** Annuelle
- **Facilité de récupération :** 3/5
- **Test du 2 décembre 2026 :** 200.
- **Non vérifié :** La page d'accueil répond 200, aucun fichier n'a été téléchargé ni relu.
- **Alimente quelle partie du site :** Dotations et fiscalité locale, complément de l'OFGL.
- **Limites :** La page d'accueil répond 200, aucun fichier n'a été téléchargé ni relu.

## PLF 2027, opérateurs de l'État

- **URL :** https://data.economie.gouv.fr/explore/assets/plf-2027-liste-d-operateurs-par-programme-et-ministere/
- **Poste(s) :** Collectivités et opérateurs
- **Périmètre :** Liste des opérateurs par programme ; d'autres jeux PLF 2027 donnent les comptes de résultat, bilans, emplois et rémunérations.
- **API :** oui. Opendatasoft, sans clé, sur data.economie.gouv.fr.
- **Format :** CSV, JSON
- **Licence :** Licence Ouverte
- **Historique :** Jeux modifiés les 9 et 24 novembre 2026
- **Mise à jour :** Annuelle, avec le PLF
- **Facilité de récupération :** 5/5
- **Test du 2 décembre 2026 :** 200. 31 jeux du catalogue contiennent « opérateurs ».
- **Alimente quelle partie du site :** Budgets des universités, agences et autres opérateurs.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Insee, comptes des administrations publiques et dépenses par fonction

- **URL :** https://www.insee.fr/fr/statistiques/8735252
- **Poste(s) :** Collectivités et opérateurs, Vue d'ensemble
- **Périmètre :** État, collectivités, opérateurs, Sécurité sociale, et ventilation par fonction (COFOG). Tableaux et catalogue Insee également testés (200).
- **API :** oui. Portail API Insee https://portail-api.insee.fr/ (200), clé gratuite. Non testé avec une clé.
- **Format :** XLSX, CSV
- **Licence :** Licence Ouverte (à confirmer sur chaque tableau)
- **Historique :** Comptes nationaux, séries longues
- **Mise à jour :** Annuelle
- **Facilité de récupération :** 3/5
- **Test du 2 décembre 2026 :** 200 sur les pages citées.
- **Chiffre récent :** APU 2024 : 1 672 Md€, soit 57,0 % du PIB (Insee Première n° 2093). Collectivités 322 Md€, opérateurs 122 Md€ (2024).
- **Alimente quelle partie du site :** Vue « tout l'argent public », totaux par administration et par fonction.
- **Limites :** Voir le test et le périmètre ci-dessus.

## info.gouv.fr, bilans financiers de France 2030 et du PIA

- **URL :** https://www.info.gouv.fr/organisation/secretariat-general-pour-l-investissement-sgpi/bilans-financiers-du-pia
- **Poste(s) :** Investissements et France 2030
- **Périmètre :** Montants engagés et décaissés du plan France 2030, par action.
- **API :** non. Non testé.
- **Format :** Non vérifié
- **Licence :** Non vérifiée
- **Historique :** Trimestriel d'après la recherche web
- **Mise à jour :** Trimestrielle (non vérifiée)
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 403 robots.
- **Non vérifié :** Page bloquée aux robots (403).
- **Chiffre récent :** T1 2026, d'après la recherche web : enveloppe 54 Md€, 42 Md€ engagés, 18,1 Md€ décaissés, 9 410 projets, 11 580 bénéficiaires.
- **Alimente quelle partie du site :** Suivi d'exécution de France 2030.
- **Limites :** Page bloquée aux robots (403).

## info.gouv.fr, lauréats de France 2030

- **URL :** https://www.info.gouv.fr/grand-dossier/france-2030/laureats
- **Poste(s) :** Investissements et France 2030
- **Périmètre :** Liste des projets et bénéficiaires.
- **API :** non. Non testé.
- **Format :** Non vérifié
- **Licence :** Non vérifiée
- **Historique :** Non vérifié
- **Mise à jour :** Non vérifiée
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 403 robots.
- **Non vérifié :** Page bloquée aux robots (403).
- **Alimente quelle partie du site :** Liste des bénéficiaires de France 2030, une fois récupérée à la main.
- **Limites :** Page bloquée aux robots (403).

## budget.gouv.fr, documents budgétaires

- **URL :** https://www.budget.gouv.fr/documents-budgetaires
- **Poste(s) :** Vue d'ensemble
- **Périmètre :** PLF, LFI, loi de règlement, projets et rapports annuels de performances, jaunes, documents de politique transversale.
- **API :** non. Aucun.
- **Format :** PDF, parfois CSV
- **Licence :** Licence Ouverte (non vérifiée)
- **Historique :** Annuel
- **Mise à jour :** Annuelle, et au fil des textes
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 200, page courte. Les liens profonds vers les exercices 2026 et 2027 n'ont pas été relus en détail.
- **Alimente quelle partie du site :** Point d'entrée vers les jaunes et les documents de politique transversale.
- **Limites :** Voir le test et le périmètre ci-dessus.

## data.economie.gouv.fr, portail de la Direction du budget

- **URL :** https://data.economie.gouv.fr/api/explore/v2.1/console
- **Poste(s) :** Vue d'ensemble
- **Périmètre :** Catalogue des jeux budgétaires : PLF par destination, situations mensuelles, PLRG, jaunes, opérateurs. Dernier jeu par destination trouvé : PLF 2025 (11 octobre 2024). Pas de LFI 2026 officielle trouvée sur ce portail.
- **API :** oui. Opendatasoft Explore v2.1, sans clé.
- **Exemple d'appel :**

```bash
curl -sS "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets?limit=10&where=search(title,%22destination%22)"
```

- **Format :** CSV, JSON
- **Licence :** Licence Ouverte
- **Historique :** Jeux récents à partir du PLF 2025 ; beaucoup de jeux anciens (2012-2014) encore en ligne
- **Mise à jour :** À chaque PLF, et mensuelle pour l'exécution
- **Facilité de récupération :** 5/5
- **Test du 2 décembre 2026 :** 200. Jeux PLF 2025 par destination et opérateurs PLF 2027 présents.
- **Alimente quelle partie du site :** Source officielle privilégiée pour le budget de l'État, quand le jeu de l'année est publié.
- **Limites :** Voir le test et le périmètre ci-dessus.

## data.gouv.fr, catalogue national

- **URL :** https://www.data.gouv.fr/api/1/swagger.json
- **Poste(s) :** Vue d'ensemble, Achats publics
- **Périmètre :** Tous les jeux publiés par l'administration française, dont les DECP et le RNA.
- **API :** oui. API REST, sans clé en lecture.
- **Exemple d'appel :**

```bash
curl -sS "https://www.data.gouv.fr/api/1/datasets/?q=budget&page_size=5"
```

- **Format :** JSON (métadonnées) ; fichiers selon le jeu
- **Licence :** Selon le jeu, souvent Licence Ouverte
- **Historique :** Catalogue vivant
- **Mise à jour :** Continue
- **Facilité de récupération :** 5/5
- **Test du 2 décembre 2026 :** 200.
- **Alimente quelle partie du site :** Découverte de nouveaux jeux, téléchargement des DECP et du RNA.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Conseil d'orientation des retraites

- **URL :** https://www.cor-retraites.fr/
- **Poste(s) :** Vue d'ensemble, Santé, Sécu, hôpitaux
- **Périmètre :** Dépenses de retraites et projections. Les retraites sont le premier poste des APU, surtout hors budget de l'État.
- **API :** non. Non testé.
- **Format :** PDF, tableaux (non vérifiés)
- **Licence :** Non vérifiée
- **Historique :** Rapports annuels
- **Mise à jour :** Annuelle
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 200.
- **Non vérifié :** Page d'accueil seulement ; aucun rapport n'a été téléchargé.
- **Alimente quelle partie du site :** Explications et projections du poste retraites.
- **Limites :** Page d'accueil seulement ; aucun rapport n'a été téléchargé.

## Chaque Euro, visualisation existante

- **URL :** https://chaqueeuro.fr/argent-public
- **Poste(s) :** Vue d'ensemble
- **Périmètre :** Site existant qui montre déjà une partie de l'argent public. Utile comme repère, pas comme source primaire.
- **API :** non. Aucun.
- **Format :** HTML
- **Licence :** À lire sur le site
- **Historique :** Non vérifié
- **Mise à jour :** Non vérifiée
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 200.
- **Alimente quelle partie du site :** Inspiration d'interface, pas une source de chiffres à reprendre tels quels.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Données ouvertes de l'Assemblée nationale

- **URL :** https://data.assemblee-nationale.fr/
- **Poste(s) :** Vue d'ensemble
- **Périmètre :** Travaux parlementaires, dont les questions écrites, utiles pour combler les trous de données.
- **API :** non. Portail de données, API non testée.
- **Format :** Selon les jeux
- **Licence :** À lire sur le portail
- **Historique :** Travaux de l'Assemblée
- **Mise à jour :** Continue
- **Facilité de récupération :** 3/5
- **Test du 2 décembre 2026 :** 200.
- **Alimente quelle partie du site :** Piste pour combler les trous : questions écrites, rapports.
- **Limites :** Voir le test et le périmètre ci-dessus.

## Données ouvertes du Sénat

- **URL :** https://data.senat.fr/
- **Poste(s) :** Vue d'ensemble
- **Périmètre :** Travaux du Sénat, dont les questions écrites.
- **API :** non. Portail de données. Certaines pages profondes ont renvoyé 403.
- **Format :** Selon les jeux
- **Licence :** À lire sur le portail
- **Historique :** Travaux du Sénat
- **Mise à jour :** Continue
- **Facilité de récupération :** 3/5
- **Test du 2 décembre 2026 :** 200 sur l'accueil.
- **Alimente quelle partie du site :** Piste pour combler les trous : questions écrites, rapports.
- **Limites :** Voir le test et le périmètre ci-dessus.

## CADA et Madada, accès aux documents administratifs

- **URL :** https://www.cada.fr/
- **Poste(s) :** Vue d'ensemble
- **Périmètre :** Procédure pour demander un document administratif non publié (délai d'un mois, puis saisine de la CADA). Madada (https://madada.fr/, 200) aide à déposer et suivre une demande.
- **API :** non. Aucun.
- **Format :** HTML
- **Licence :** Sans objet
- **Historique :** Institution permanente
- **Mise à jour :** Sans objet
- **Facilité de récupération :** 2/5
- **Test du 2 décembre 2026 :** 200 sur cada.fr et madada.fr.
- **Chiffre récent :** Les délais et conditions sont à relire sur cada.fr avant d'écrire.
- **Alimente quelle partie du site :** Piste pour ouvrir les trous : Chorus par fournisseur, tableur des niches, détail des subventions.
- **Limites :** Voir le test et le périmètre ci-dessus.

