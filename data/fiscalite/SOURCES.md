# Sources du simulateur complet (fiscalité 2026)

Feuille de route des sources, séparée du site public. Chaque paramètre de `baremes-2026.json` porte sa source ;
ce fichier les rassemble. Généré depuis `baremes-2026.json` le 5 décembre 2026, complété à la main (section 2).

## 1. Sources par paramètre (baremes-2026.json)

| Paramètre | Source | Date / contenu |
|---|---|---|
| `pass` | https://www.service-public.gouv.fr/particuliers/vosdroits/F2302 |  |
| `smic` | https://www.service-public.gouv.fr/particuliers/vosdroits/F2300 |  |
| `salarie_prive_cotisations_salariales.sources` | https://www.service-public.gouv.fr/particuliers/vosdroits/F2302 | vérifié le 1er janvier 2026 |
| `salarie_prive_cotisations_salariales.sources` | https://www.urssaf.fr/accueil/outils-documentation/taux-baremes/taux-cotisations-secteur-prive.html | mis à jour le 1er janvier 2026 |
| `csg_crds_activite` | https://www.urssaf.fr/accueil/outils-documentation/taux-baremes/taux-cotisations-secteur-prive.html |  |
| `salarie_prive_cotisations_patronales.sources` | https://www.urssaf.fr/accueil/outils-documentation/taux-baremes/taux-cotisations-secteur-prive.html | mis à jour le 1er janvier 2026 |
| `salarie_prive_cotisations_patronales.sources` | https://www.service-public.gouv.fr/particuliers/vosdroits/F15396 | vérifié le 1er novembre 2026 |
| `salarie_prive_cotisations_patronales.sources` | https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000053228984 | Arrêté du 30 décembre 2025 : taux net moyen national AT/MP 2026 = 2,08 % (vu via résultats de recherche, PDF non téléchargé) |
| `rgdu_2026` | https://entreprendre.service-public.gouv.fr/vosdroits/F24542 |  |
| `fonctionnaire` | https://www.service-public.gouv.fr/particuliers/vosdroits/F468 |  |
| `fonctionnaire` | https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000053175170 |  |
| `impot_revenu` | https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053542636/2026-12-01 |  |
| `micro_entrepreneur_2026.sources` | https://entreprendre.service-public.gouv.fr/vosdroits/F36232 | vérifié le 1er janvier 2026 |
| `micro_entrepreneur_2026.sources` | https://www.impots.gouv.fr/professionnel/le-versement-liberatoire | modifié le 7 janvier 2026 |
| `tva` | https://www.economie.gouv.fr/cedef/taux-tva-france-et-union-europeenne |  |
| `tva.part_effective_panier` | https://www.insee.fr/fr/statistiques/fichier/5347220/ES_522-523_FR.pdf |  |
| `consommation_menages_2025` | https://www.insee.fr/fr/statistiques/fichier/2830276/econ-gen-conso-menage-fonction-2.xlsx |  |
| `accises_energie_2026` | https://entreprendre.service-public.gouv.fr/vosdroits/F31222 |  |
| `tabac_2026.sources` | https://www.douane.gouv.fr/sites/default/files/ba_files/da/2026-08/Circulaire%20juillet%202026.pdf | Circulaire douane tabacs 2026, CIBS L314-21 et L314-24, arrêté du 24 décembre 2025 |
| `tabac_2026.sources` | https://dnf.asso.fr/prix-du-tabac-fevrier-2026/ | Prix moyen pondéré 12,43 €, source Douanes Open Data (source associative, secondaire) |
| `alcool_2026` | https://entreprendre.service-public.gouv.fr/vosdroits/F32101 | vérifié le 20 juillet 2026 |
| `taxe_fonciere_2025` | https://www.impots.gouv.fr/sites/default/files/media/9_statistiques/0_etudes_et_stats/0_publications/dgfip_statistiques/2026/num46_05/dgfip_stat_46_tf_2026.pdf |  |
| `taxe_habitation_residences_secondaires` | https://www.impots.gouv.fr/sites/default/files/media/9_statistiques/0_etudes_et_stats/0_publications/dgfip_statistiques/2026/num52_10/dgfipstat_52_thrs_2025.pdf |  |
| `revenus_du_capital_2026.sources` | https://entreprendre.service-public.gouv.fr/actualites/A18796 | publié le 10 février 2026 |
| `revenus_du_capital_2026.sources` | https://www.service-public.gouv.fr/particuliers/vosdroits/F2329 | vérifié le 30 juin 2026 |
| `revenus_du_capital_2026.sources` | https://www.service-public.gouv.fr/particuliers/vosdroits/F22449 | vérifié le 15 avril 2026 |
| `revenus_du_capital_2026.sources` | https://www.boss.gouv.fr/portail/accueil/regles-dassujettissement/contribution-sociale-generalisee.html | art. 12 LFSS 2026 (loi n° 2025-1403 du 30 décembre 2025) |
| `assurance_vie_2026.sources` | https://www.service-public.gouv.fr/particuliers/vosdroits/F22414 | vérifié le 15 avril 2026 (abattement 4 600 / 9 200 €, 7,5 % ou 12,8 %, seuil 150 000 €) |
| `assurance_vie_2026.sources` | https://www.impots.gouv.fr/particulier/questions/jai-effectue-des-retraits-sur-mon-contrat-dassurance-vie-quelles-sont-les | encours de 150 000 € et fractions 7,5 % / 12,8 % |
| `assurance_vie_2026.sources` | https://www.service-public.gouv.fr/particuliers/vosdroits/F2329 | vérifié le 30 juin 2026 : prélèvements sociaux de l'assurance-vie 2026 = 17,2 % (la hausse à 18,6 % ne la concerne pas) |
| `assurance_vie_2026.sources` | https://www.boss.gouv.fr/portail/accueil/regles-dassujettissement/contribution-sociale-generalisee.html | art. 12 LFSS 2026, IV de l'art. L. 136-8 CSS : produits d'assurance-vie exclus de la hausse de CSG |
| `revenus_fonciers` | https://www.service-public.gouv.fr/particuliers/vosdroits/F1991 |  |
| `tsca_assurance` | https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000048835732 |  |
| `tsca_assurance.complementaire_sante_tsa.sources` | https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000042698839 | art. L. 862-4 CSS, II : TSA 13,27 % (contrats responsables et solidaires), +7 points sinon ; exonération de TSCA : CGI art. 995, 18° |
| `tsca_assurance.complementaire_sante_tsa.sources` | https://drees.solidarites-sante.gouv.fr/sites/default/files/2024-07/CS24%20-%20Annexe%201%20bis%20-%20La%20taxation%20des%20compl%C3%A9mentaires%20sant%C3%A9.pdf | 96,0 % des cotisations en contrats responsables et solidaires (2022) |
| `part_proprietaires` | https://www.insee.fr/fr/statistiques/9055697 | 1er janvier 2026 |
| `taux_epargne_par_quintile_2022` | https://www.insee.fr/fr/statistiques/8272803 |  |
| `accises_energie_logement_2026` | https://www.legifrance.gouv.fr/loda/id/JORFTEXT000046820130/ |  |

## 2. Sources ajoutées pour l'application

| Paramètre | Source | Note |
|---|---|---|
| Barème IR 2026, quotient familial, décote | https://www.impots.gouv.fr/www2/fichiers/documentation/brochure/ir_2026/pdf_som/21-calcul_impot_369a382.pdf | repris de `app/src/lib/impot.ts` |
| Abattements micro-BIC 71 % / 50 % et micro-BNC 34 % (minimum 305 €) | https://entreprendre.service-public.gouv.fr/vosdroits/F23267 | vérifié le 13 mai 2026 (lu le 5 déc. 2026) |
| Salaire net médian du privé 2024 : 2 190 €/mois | https://www.insee.fr/fr/statistiques/8657156 | Insee Première n° 2079 ; valeur par défaut du revenu |
| Structure de la consommation 2025 par poste et taux effectifs de TVA | `tools/tva_structure.py` → `tools/tva_structure_sortie.json` | Insee, comptes nationaux 2025 |
| Contribution de la France au budget de l'UE (PSR-UE 2026 : 28 440 M€) | Jaune budgétaire PLF 2027, « Relations financières avec l'UE » | via `app/src/data/europe.json` |

## 3. Copies locales

Les copies des pages et PDF consultés sont dans `sources/` (non versionnées : environ 15 Mo, à retélécharger avec
`tools/get.sh URL nom`). Fichiers : `30169419.html`, `accise-regions.html`, `accise-regions.txt`, `agirc-circ-2026.pdf`, `agirc-circ-2026.txt`, `agirc.html`, `agirc.txt`, `cibs-tarifs-2026.html`, `decret-2025-1341.html`, `decret-2025-1341.txt`, `dgfip-tf-2025.pdf`, `dgfip-tf-2025.txt`, `dnf-tabac-fev2026.html`, `dnf-tabac-fev2026.txt`, `douane-circ-fev2026.pdf`, `douane-circ-fev2026.txt`, `douane-circ-juillet2026.pdf`, `douane-circ-juillet2026.txt`, `fonctionnaire.html`, `fonctionnaire.txt`, `insee-coicop-catalogue.html`, `insee-conso-2017.html`, `insee-conso-2017.txt`, `insee-conso-2025-page.html`, `insee-conso-2025-page.txt`, `insee-conso-detail.xlsx`, `insee-conso-eff-fonction.xlsx`, `insee-conso-fonction.html`, `insee-conso-fonction.txt`, `insee-conso-menages-fonction-2025.xlsx`, `insee-conso-produits-menages.xlsx`, `insee-depenses-menages-2017.html`, `insee-depenses-menages-2017.txt`, `insee-epargne-2022.html`, `insee-epargne-2022.txt`, `insee-es522-523.pdf`, `insee-es522-523.txt`, `insee-parc-2026.html`, `insee-parc-2026.txt`, `jaune2027-pensions.pdf`, `micro-cotisations.html`, `micro-cotisations.txt`, `pea.html`, `pea.txt`, `ps-capital.html`, `ps-capital.txt`, `retraite-complementaire.html`, `rgdu.html`, `rgdu.txt`, `smic.html`, `smic.txt`, `sp-cotisations-patronales.html`, `sp-tva.html`, `taxation-boissons.html`, `taxation-boissons.txt`, `tva-cedef.html`, `tva-eco.html`, `tva-energie.html`, `tva-energie.txt`, `tva-taux.html`, `tva-taux.txt`, `urssaf-public.html`, `urssaf-public.txt`, `urssaf-taux-prive.html`, `urssaf-taux-prive.txt`, `x-menages.html`, `x.html`.

## 4. Chaîne de calcul

1. `baremes-2026.json` (paramètres sourcés) et `tools/tva_structure_sortie.json` (TVA par poste).
2. `tools/cas_tests.py` : 5 cas de référence (résultats dans `cas-tests.md`).
3. `tools/export_app.py` : écrit `app/src/data/fiscalite-2026.json`, lu par le moteur `app/src/lib/fiscalite.ts`.
4. `app/src/lib/fiscalite.test.ts` : le moteur retombe sur les 5 cas à 1 € près (`npm test`).
