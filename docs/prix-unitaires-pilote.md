# Pilote de prix unitaires (hors médicaments) — mobilier, Vélizy-Villacoublay

*Scraping de dernier recours, autorisé par Nathan (t160u). Connecteur `connectors/bpu_pilote.py`, données `data/prix_unitaires/bpu_mobilier_velizy.json`, tests `tests/test_bpu_pilote.py`.*

## Ce qui a été cherché et ce qui est accessible proprement
| Piste | Résultat |
|---|---|
| **DCE sur profils acheteurs** (BPU) | BPU **vides** (modèles à remplir) : les prix des offres restent confidentiels (secret des affaires) ; non retenu. |
| **Délibérations / décisions d'exécution** qui annexent le BPU révisé | **Retenu** : PDF publics, sans connexion ni captcha. Exemple trouvé : **Ville de Vélizy-Villacoublay** (marché 2020-38, mobilier). |
| Niort (délibération 2022 sur un accord-cadre fauteuils/mobilier de bureau) | Lu : seulement les montants maximum par lot (180 k€, 100 k€, 120 k€ TTC), **aucun prix unitaire**. |
| Montélimar (décision du maire, avenant n° 4, BPU complémentaire 2023) | Extrait vu dans un moteur de recherche (copie hébergée par un agrégateur tiers) : *Chaise 4 pieds tailles 2 et 3 = 47,20 € HT, écotaxe incluse* ; **non vérifié sur le document d'origine, non repris dans les données**. |
| Occitanie (BPU .xls de consultation), Gironde, Hauts-de-Seine | BPU de consultation (vides) ou avis sans prix : pas de prix à extraire. |
| Bastia (rapport de CAO) | Totaux DQE par candidat (8 864,76 / 6 634,85 / 6 195,00 € HT), pas de prix unitaires. |

## Garde-fous respectés
`robots.txt` de velizy-villacoublay.fr : `Disallow:` vide (tout autorisé), vérifié à chaque exécution (`urllib.robotparser`). Mentions légales : usage « personnel, associatif ou professionnel », source indiquée, pas de diffusion commerciale ou publicitaire → source citée ici, usage non commercial. User-Agent honnête, 3 s entre deux requêtes, cache disque, 3 PDF. Aucun compte, captcha ni connexion.

## Premiers prix (HT, Vélizy-Villacoublay, marché 2020-38, lot 2 « mobilier éducatif », titulaire MOBIDECOR)
| Produit | 2021 (initial) | 2023 (avenant 2, +23,10 %) | 2024 (avenant 3, +4,5 %) | Hausse totale |
|---|---|---|---|---|
| Chaise (réf. 1) | 24,50 € | 30,16 € | **31,52 €** | +28,7 % |
| Chaise (réf. 2) | 32,50 € | 40,01 € | **41,81 €** | +28,7 % |
| Table rectangulaire 120×60 | 74,50 € | 91,72 € | 95,85 € | +28,7 % |
| Armoire haute | 295,00 € | 363,20 € | 379,55 € | +28,7 % |
| Bureau de professeur | 230,00 € | 283,18 € | 295,92 € | +28,7 % |

Lot 6 « mobilier de restauration des écoles » (titulaire DPC, avenant 2, 2023, éco-contribution incluse) : chaise de restauration adulte 41,53 → **47,73 €** ; chaise maternelle 40,47 → **46,51 €** (+14,9 %) ; table 160×180 149,83 → 172,35 € (+15 %).

Contrôles : prix révisé = prix initial × (1 + taux annoncé) à ±0,2 point ; la chaîne d'avenants redonne les **+28,66 %** annoncés par la délibération de 2024 (tests).

## Lecture et limites
- Ce sont des **prix de bordereau** (accord-cadre à bons de commande), pas des prix payés : les remises catalogue et les quantités commandées ne sont pas connues.
- **Une commune, un titulaire par lot** : pas de comparatif entre acheteurs à ce stade. Les deux « Chaise » ne sont pas décrites (hauteur, matière) : ne pas comparer à des chaises d'autres marchés sans la fiche produit.
- Constat utile : les avenants montrent qu'un prix « fixé » au bordereau a augmenté de 28,7 % en trois ans (clause de sauvegarde déplafonnée, matières premières) — information absente de DECP.
- Pour un comparatif entre acheteurs : demander les BPU par **CADA** (acte d'engagement du titulaire retenu) ou surveiller d'autres délibérations d'avenant ; la recherche ciblée « avenant BPU + prix unitaires » a donné ici 1 commune exploitable sur ~6 testées.
