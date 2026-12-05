# Cas tests chiffrés du simulateur complet — passe 2

Calculés par `tools/cas_tests.py` (lit `baremes-2026.json` et `tools/tva_structure_sortie.json`), sortie
`tools/cas_tests_sortie.json`. Montants annuels en euros. **Aucun recoupement avec les simulateurs officiels URSSAF /
impots.gouv** (formulaires en ligne). Contrôles internes : net du SMIC 18 023,25 € contre 18 023,34 € officiel ;
RGDU au SMIC du 1er janvier 2026 : 8 709 € contre 8 708,99 € (service-public).

## Nouveauté passe 2 : TVA sur toute la consommation

1. **Revenu disponible estimé** = net après cotisations − IR (+ loyers perçus − IR et PS fonciers pour l'investisseur ;
   pour l'auto-entrepreneur : CA − cotisations − IR, **avant charges professionnelles**, donc surestimé).
2. **Taux d'épargne** selon le revenu disponible par unité de consommation (échelle OCDE : 1 / 0,5 / 0,3), interpolé
   entre les moyennes des quintiles (Insee Focus n° 338, 2022 : −29 %, 0 %, 6 %, 10 %, 27 %).
3. **Consommation totale estimée** = revenu disponible × (1 − taux d'épargne). Elle inclut les loyers imputés des
   propriétaires (fictifs).
4. **Répartition** selon la structure Insee 2025 par poste (comptes nationaux, COICOP). Les courses déclarées
   remplacent le poste alimentation ; le carburant déclaré (ou la moyenne) remplace le poste carburant ; les autres
   postes sont ajustés au prorata.
5. **TVA** par poste = dépense × taux effectif du poste (`tools/tva_structure.py`) ; **accises** énergie du logement et
   carburant en plus.

Taux effectifs de TVA (part de TVA dans la dépense TTC) par poste, 2025 :

| Poste | Part de la consommation | Taux effectif de TVA |
|---|---|---|
| Alimentation | 12,3 % | 5,2 % |
| Alcool / tabac | 1,3 % / 1,5 % | 16,7 % (+ accises) |
| Loyers (payés + imputés) | 19,6 % | 0 % |
| Entretien du logement, eau, charges | 3,8 % | 10,0 % |
| Énergie du logement | 4,2 % | 16,7 % (+ accises) |
| Carburants | 3,2 % | 16,7 % (+ accise) |
| Resto et hébergement | 9,0 % | 9,1 % |
| Assurance et finance | 7,7 % | 0 % (TSCA à la place) |
| Autres biens et services | 36,9 % | 12,7 % |
| **Ensemble** | 100 % | **8,2 %** (9,6 % hors loyers imputés ; repère Ines 2016 : 10,7 %) |

## Résultats passe 2

| Cas | Taux d'épargne | Conso estimée | Conso payée (hors loyers imputés) | TVA totale | Accise énergie | Accise carburant | Travail + patrimoine (hors conso) | **Total payé par toi** | Part employeur |
|---|---|---|---|---|---|---|---|---|---|
| 1 smic seul locataire | -16.8 % | 21 048 | 21 048 | 2 026 | 79 | 583 | 4 745 | **7 432** | 2 032 |
| 2 3000 cadre proprietaire | 4.1 % | 25 904 | 22 397 | 2 148 | 87 | 287 | 10 114 | **12 636** | 12 581 |
| 3 couple 2 enfants | 1.7 % | 50 902 | 50 902 | 4 862 | 209 | 692 | 14 624 | **20 386** | 21 344 |
| 4 autoentrepreneur bnc 40k | 5.4 % | 26 769 | 26 769 | 2 585 | 113 | 373 | 11 708 | **14 778** | sans objet |
| 5 investisseur pea locatif | 14.7 % | 35 889 | 30 390 | 3 122 | 136 | 450 | 18 864 | **22 572** | 20 836 |

Comparaison avec la passe 1 (qui ne comptait la TVA que sur les courses et le carburant) : cas 1 : 5 805 → 7 432 € ;
cas 2 : 10 427 → 12 636 € ; cas 3 : 15 062 → 20 386 € ; cas 4 : 11 708 → 14 778 € ; cas 5 : 18 864 → 22 572 €.
(La passe 1 du cas 1 passe de 5 777 à 5 805 € parce que le prix du gazole retenu est maintenant la moyenne officielle
2025, 1,619 €/l, au lieu de 1,70 € supposé.)

La part employeur augmente d'environ 0,68 point de brut : la formation et la taxe d'apprentissage sont maintenant
comptées ensemble (CUFPA 1,68 % pour ≥ 11 salariés, 1,23 % pour < 11).

## Hypothèses et limites propres aux cas
- Cas 3 et 5 : logement non précisé → locataire (3) et propriétaire (5), hypothèses.
- Cas 1 : taux d'épargne négatif (−16,8 %) : la consommation estimée (21 048 €) dépasse le revenu disponible
  (18 023 €). C'est cohérent avec l'Insee (les 20 % les plus modestes consomment plus que leur revenu disponible,
  via aides, épargne antérieure ou crédit), mais la prime d'activité n'est pas ajoutée au revenu : à afficher comme
  estimation fragile.
- Cas 4 : le revenu disponible est surestimé (charges professionnelles non déduites).
- Alcool et tabac sont inclus à hauteur de leur part moyenne dans la consommation (accises alcool non ajoutées, faibles
  sauf spiritueux).
- TSCA (assurances) non chiffrée : pas de prime moyenne sourcée.
