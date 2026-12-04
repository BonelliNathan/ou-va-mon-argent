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

Pages consultées pour les paramètres (non téléchargées) :
- CGI art. 197 en vigueur (LFI 2026) : https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053542636/2026-12-01
- Déduction forfaitaire de 10 % (509 € / 14 555 €) : https://www.service-public.gouv.fr/particuliers/vosdroits/F1989
- Cotisations salariales et CSG/CRDS 2026 : https://www.service-public.gouv.fr/particuliers/vosdroits/F2302
