# Données à télécharger

> Tous les fichiers utilisés par le site, avec leur source, leur date et leur licence. Ils sont produits par les scripts du [dépôt GitHub](https://github.com/BonelliNathan/ou-va-mon-argent) à partir des sources officielles ; aucun chiffre n’est saisi à la main.

| Fichier | Contenu | Source | Licence |
|---|---|---|---|
| [aide-app.json](/aide-app.json) (JSON) | Aide publique au développement de la France 2024 par pays, région, canal ; Maghreb, Ukraine, UE, multilatéral | OCDE, API SDMX (DAC2A, DAC3A, DAC1), extrait le 3 décembre 2026 | Conditions d’utilisation de l’OCDE |
| [aide-par-pays.csv](/donnees/aide-par-pays.csv) (CSV) | Aide par pays receveur, 2020 à 2024 : net, brut, dons, prêts, remboursements, multilatéral imputé, humanitaire, engagements (millions de dollars US courants) | OCDE DAC2A et DAC3A | Conditions d’utilisation de l’OCDE |
| [ukraine-estimations.csv](/donnees/ukraine-estimations.csv) (CSV) | Estimations de l’aide à l’Ukraine hors aide au développement, avec leurs sources | Sources citées ligne par ligne | Selon chaque source |
| [offre-unique.json](/offre-unique.json) (JSON) | Marchés publics 2025 : taux d’offre unique par acheteur, par procédure et par système de publication | DECP « decp-2022-marches-valides », data.economie.gouv.fr | Licence Ouverte Etalab 2.0 |
| [prix-unitaires.json](/prix-unitaires.json) (JSON) | Prix unitaires de mobilier scolaire relevés dans des pièces de marchés, avec la source de chaque ligne | Pièces publiées par les acheteurs | Documents administratifs publics |
| [deputes.json](/deputes.json) (JSON) | 574 députés de la XVIIe législature : groupe, siège, circonscription, indemnité de fonction, participation aux scrutins publics et présence en commission ; montants officiels 2026 (indemnité, DFP, crédit collaborateurs, budget de l’Assemblée) | Assemblée nationale, open data AMO10, scrutins et agenda (Licence Ouverte) ; fiche de synthèse n° 7 (janvier 2026) et budget 2026 ; extrait le 6 décembre 2026 | Licence Ouverte / Open Licence (données) ; documents officiels (montants) |
| [eurodeputes.json](/eurodeputes.json) (JSON) | 80 eurodéputés en fonction sur 81 sièges français, au 8 décembre 2026 : groupe, parti, votes par appel nominal (119 jours, du 17 juillet 2024 au 26 novembre 2026), registre de présence (130 jours), discours, déclarations de conflit d’intérêts, lignes HATVP ; salaire brut 11 255,26 €, frais généraux 4 950 €, indemnité journalière 359 €, plafond assistants 32 072 € | Parlement européen, API open data (CC BY 4.0) ; Office des publications (statut, décision 2023/2061, mesures d’application, barème des fonctionnaires) ; HATVP liste.csv (Licence Ouverte) ; extrait le 8 décembre 2026 | CC BY 4.0 (Parlement) ; actes officiels (montants) ; Licence Ouverte (HATVP) |
| [simulateur.json](/simulateur.json) (JSON) | Crédits de paiement 2026 par mission du budget général ; voté et dépensé 2025 par mission ; dépense publique 2025 par administration et par fonction ; population INSEE, taux de change BCE | Loi de finances pour 2026 (état B), PLRG 2025 (annexe 1), Insee (comptes nationaux, tableau 3.307), INSEE, BCE, extrait le 4 décembre 2026 | Licence Ouverte Etalab 2.0 (LFI, INSEE) ; BCE : réutilisation avec mention de la source |
| [dette.json](/dette.json) (JSON) | Détenteurs de la dette négociable de l’État (titres S13111) : investisseurs étrangers (non-résidents), Banque de France, banques, assurances, OPC, ménages, autres ; historique de la part des investisseurs étrangers depuis 2008 | Banque de France, Webstat, jeu DET2, mise à jour le 23 septembre 2026, extrait le 7 décembre 2026 | Données de la Banque de France, accès libre et gratuit ; réutilisation avec mention de la source (mentions légales Webstat) |
| [retraites.json](/donnees/retraites.json) (JSON) | Dépenses de retraites (422,2 Md€ en 2025), trois lectures du solde, ratio cotisants/retraités, pension relative, engagements fonctionnaires, comparaisons OCDE, rendements boursiers historiques (Shiller) et paramètres du simulateur | COR (rapport annuel 2026), Cour des comptes (2025), CGE, OCDE (*Pensions at a Glance*), Robert Shiller ; généré le 12 décembre 2026 | Licence Ouverte Etalab 2.0 (COR, Cour des comptes) ; conditions OCDE ; domaine public (Shiller) |
| [prelevements.json](/donnees/prelevements.json) (JSON) | Prélèvements obligatoires en France en 2025 (1 305,1 Md€, 43,6 % du PIB), ventilation par bénéficiaire et par poste (impôts, cotisations, CSG) et contrôle croisé | Insee, comptes nationaux annuels base 2020, tableaux 3.216 et 3.217 (compte provisoire 2025) | Licence Ouverte Etalab 2.0 |
| [niches.json](/donnees/niches.json) (JSON) | Dépenses fiscales (niches fiscales) prévues pour 2026 : coût total (88,3 Md€), principales niches et bénéficiaires | Projet de loi de finances 2026, annexe *Évaluation des voies et moyens* (tome II) et *Budget vert* | Licence Ouverte Etalab 2.0 |

## Comment citer

« Où va mon argent, d’après [source d’origine], [date d’extraction] ». Merci de citer aussi la source d’origine (OCDE, DECP, loi de finances…).

## Pour les agents et les IA

- [llms.txt](/llms.txt) : présentation courte du site pour les modèles de langage.
- [llms-full.txt](/llms-full.txt) : tout le texte du site en Markdown.
- Chaque page existe aussi en Markdown : ajouter `index.md` à son adresse (par exemple [/marches/index.md](/marches/index.md)).
