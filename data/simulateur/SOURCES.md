# Données du simulateur « Où va mon argent »

Téléchargées le 4 décembre 2026 (Bogotá, UTC-5). Aucune valeur saisie à la main : `tools/build_simulateur.py`
relit ces fichiers et écrit `app/public/simulateur.json`. Les paramètres de l'impôt sont dans `app/src/lib/impot.ts`,
avec leur source en commentaire, et vérifiés par `app/src/lib/impot.test.ts` sur les tableaux de la brochure.

| Fichier | Contenu | Source officielle |
|---|---|---|
| `lfi2026-texte-adopte.html` | Loi n° 2026-103 du 19 février 2026 de finances pour 2026, texte adopté ; état B (article 148) : crédits de paiement par mission du budget général | Assemblée nationale, https://www.assemblee-nationale.fr/dyn/17/textes/l17t0227_texte-adopte-seance (fichier : https://www.assemblee-nationale.fr/dyn/opendata/PRJLANR5L17BTA0227.html) |
| `insee-population-1er-janvier.html` | Population de la France au 1er janvier 2026 : 69 082 milliers (provisoire) | INSEE, https://www.insee.fr/fr/statistiques/5225246 |
| `bce-usd-eur-annuel.csv` | Taux de change annuel moyen, dollars US pour 1 euro (série EXR.A.USD.EUR.SP00.A) | BCE, https://data-api.ecb.europa.eu/service/data/EXR/A.USD.EUR.SP00.A?format=csvdata&startPeriod=2020 |
| `brochure-ir2026-calcul.pdf` | Brochure pratique IR 2026, chapitre « Calcul de l'impôt » (barème, décote, plafonnement, tableaux d'impôt) | impots.gouv.fr, https://www.impots.gouv.fr/www2/fichiers/documentation/brochure/ir_2026/pdf_som/21-calcul_impot_369a382.pdf |
| `plrg2025-annexe1-etat-cp.csv` | PLRG 2025, annexe 1 : par mission et programme, crédits LFI 2025, crédits ouverts et dépenses constatées 2025 (CP) | Direction du Budget, data.economie.gouv.fr, https://data.economie.gouv.fr/api/v2/catalog/datasets/projet-de-loi-relatif-aux-resultats-de-la-gestion-et-portant-approbation-des-comptes-de-lannee-plrg-2025/attachments/annexe1_etat_cp_2025csv (page : https://data.economie.gouv.fr/explore/dataset/projet-de-loi-relatif-aux-resultats-de-la-gestion-et-portant-approbation-des-comptes-de-lannee-plrg-2025/), Licence Ouverte 2.0 |
| `service-public-smic-F2300.html` | Smic temps plein : 1 897,35 € brut par mois, 22 768,20 € brut et 18 023,34 € net par an (page vérifiée le 1er décembre 2026) | service-public.fr, https://www.service-public.gouv.fr/particuliers/vosdroits/F2300 |
| `insee-ip2079-salaires-prive-2024.html` | Salaire net médian du privé 2024 : 2 190 € par mois en équivalent temps plein | Insee Première n° 2079, 23 octobre 2025, https://www.insee.fr/fr/statistiques/8657156 |
| `T_3307_fr.xlsx` | Insee, comptes nationaux annuels 2025 (base 2020), tableau 3.307 : dépenses consolidées des administrations publiques par sous-secteur (État, opérateurs, collectivités locales, Sécurité sociale) et par fonction COFOG, 2009 à 2025, en milliards d'euros | Insee, https://www.insee.fr/fr/statistiques/fichier/8988847/T_3307_fr.xlsx (page : https://www.insee.fr/fr/statistiques/8988847?sommaire=8988934, parue le 4 juin 2026 ; copie `insee-cofog-2025-page.html`) |

Pages consultées pour les paramètres (non téléchargées) :
- CGI art. 197 en vigueur (LFI 2026) : https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053542636/2026-12-01
- Déduction forfaitaire de 10 % (509 € / 14 555 €) : https://www.service-public.gouv.fr/particuliers/vosdroits/F1989
- Cotisations salariales et CSG/CRDS 2026 : https://www.service-public.gouv.fr/particuliers/vosdroits/F2302

Pages consultées et non retenues (pourquoi : `docs/methode-mon-argent.md`, « Ce qui n'est pas estimé ») :
- TVA, taux d'effort par décile (CPO 2015) : https://www.ccomptes.fr/sites/default/files/EzPublish/20151216-rapport-Boutchenik-effets-redistributifs-de-la-TVA-.pdf ; Cour des comptes 2022 : https://www.ccomptes.fr/fr/documents/63327
- CSG, taux d'affectation par attributaire 2023-2025 (rapport CCSS) : https://www.vie-publique.fr/files/rapport/pdf/299158.pdf ; LFSS 2026 : https://www.legifrance.gouv.fr/loda/id/JORFTEXT000053226384
