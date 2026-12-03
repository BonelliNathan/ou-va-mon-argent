# Pourquoi certains acheteurs ont un fort taux d'offre unique ? (DECP 2025)

*Généré à partir de `data/marches/decp_pourquoi_unique_2025.json` (connecteur `python3 -m connectors decp_pourquoi_unique`). Source : DECP « marchés valides », data.economie.gouv.fr, marchés notifiés en 2025, offres connues uniquement (« MQ NC » exclu).*

## 1. Repères nationaux
- Taux d'offre unique 2025 : **24.6 %** (hors marchés sans publicité ni concurrence : **20.5 %**). Ces marchés sans mise en concurrence (SPMC) ne pèsent que 5.9 % des marchés.
- Par procédure :

| Procédure | Marchés | Offre unique |
|---|---|---|
| Procédure adaptée | 143999 | 20.4 % |
| Appel d'offres ouvert | 89444 | 19.7 % |
| Marché passé sans publicité ni mise en concurrence préalable | 14617 | 89.5 % |
| Procédure avec négociation | 5271 | 24.1 % |
| Appel d'offres restreint | 4160 | 37.7 % |
| Dialogue compétitif | 192 | 20.5 % |

→ **Facteur 1 (structurel)** : la procédure sans publicité ni mise en concurrence a ~90 % d'offre unique par construction (urgence, exclusivité technique). Mais seuls **5 des 40** acheteurs à ≥ 50 % d'offre unique ont plus de la moitié de SPMC (SEMBREIZH, un centre hospitalier, etc.).

## 2. Les acheteurs au fort taux (≥ 50 %, ≥ 50 marchés) — 12 premiers par volume d'offres uniques

| Acheteur | Marchés (offres connues) | Offre unique | Part SPMC | Offre unique hors SPMC | Procédure dominante | CPV (div.) des offres uniques |
|---|---|---|---|---|---|---|
| RESEAU DES ACHETEURS HOSPITALIERS | 2266 | 72.4 % | 23.6 % | 65.4 % | Appel d'offres ouvert | 48, 33, 30 |
| COMMUNE DE MARSEILLE | 2163 | 70.3 % | 13.1 % | 67.2 % | Procédure adaptée | 92, 75, 79 |
| SEMBREIZH | 643 | 68.0 % | 57.9 % | 24.7 % | Marché passé sans publicité ni mise en concurrence préalable | 71, 45, 90 |
| COLLECTIVITE DE CORSE | 680 | 51.6 % | 8.4 % | 47.2 % | Appel d'offres ouvert | 60, 45, 72 |
| REGION ILE DE FRANCE | 504 | 52.0 % | 17.1 % | 42.6 % | Procédure adaptée | 79, 45, 92 |
| DEPARTEMENT DE LA CHARENTE | 343 | 52.2 % | 4.4 % | 50.6 % | Procédure adaptée | 45, 34, 72 |
| COMMUNE DE TOULON | 245 | 66.9 % | 12.2 % | 62.3 % | Appel d'offres ouvert | 45, 50, 92 |
| ETABLISSEMENT PUBLIC FONCIER LOCAL BEARN PYRENEES | 137 | 81.8 % | 1.5 % | 81.5 % | Procédure adaptée | 45, 70, 71 |
| VAL DE SEINE AMENAGEMENT | 129 | 86.8 % | 7.0 % | 88.3 % | Appel d'offres ouvert | 45, 79, 92 |
| CENTRE HOSPITALIER DOCTEUR SCHAFFNER DE LENS | 144 | 72.2 % | 62.5 % | 27.8 % | Marché passé sans publicité ni mise en concurrence préalable | 50, 72, 33 |
| COMMUNE DE SAINT QUENTIN | 196 | 52.0 % | 10.7 % | 46.3 % | Procédure adaptée | 71, 37, 79 |
| COMMUNE DE VERSAILLES | 102 | 100.0 % | 20.6 % | 100.0 % | Appel d'offres ouvert | 45, 44, 72 |

Lecture : pour 32 des 40 acheteurs, **le taux reste ≥ 40 % même hors SPMC** (médiane 54,4 %, contre 20,5 % au national). La procédure n'explique donc pas la plupart des cas ; il faut regarder le secteur (CPV) et le comportement de l'acheteur.

## 3. Ce que montrent les CPV
- Divisions CPV au taux d'offre unique le plus haut (≥ 2 000 marchés) : **72** services informatiques 46,7 %, **92** loisirs/culture/sport 46,3 %, **60** transport 40,8 %, **66** services financiers/assurance 39,5 %, **34** matériel de transport 33,8 %, **50** réparation/maintenance 33,6 %.
- Parmi les 40 acheteurs, **16** ont la division **45 (travaux)** comme première division d'offres uniques : petits lots de travaux en procédure adaptée, où peu d'entreprises locales répondent.
- Réseau des acheteurs hospitaliers (72,4 %) : CPV 33 (matériel médical) et 48 (logiciels) — niches industrielles ; les CPV 33 et 48 ne figurent pas parmi les divisions les plus à risque au national (hors des 10 premières ≥ 2 000 marchés), donc le secteur seul n'explique pas ce taux.

## 4. Biais et qualité des données (ce qui peut gonfler le taux)
- **Offres manquantes** : 32,6 % des marchés transmis par la chaîne comptable DGFiP (« PES MARCHÉ ») n'ont pas de nombre d'offres, contre 0 % pour les plateformes. Le taux est donc calculé sur un sous-ensemble qui peut être biaisé. Taux d'offre unique DGFiP 28,2 % contre 18–27 % sur les plateformes.
- **Lignes multi-attributaires** : j'ai testé l'hypothèse « un accord-cadre à plusieurs titulaires est répété une ligne par titulaire, chacune avec « 1 offre » ». Résultat : 146 groupes / 307 lignes seulement sur 224 319 marchés à offres connues ; effet sur le taux national : 24,58 % → 24,48 %. **Négligeable au niveau national** ; marginal même pour le Réseau des acheteurs hospitaliers (hypothèse écartée comme explication principale).
- **Valeurs aberrantes** : le champ contient des valeurs comme 20 ou 31 « offres » pour certains marchés ; montants plafonds fictifs (9 999 999,99 €) : ne pas additionner les montants.
- **Versailles (100 % sur 102 marchés)** et quelques autres acheteurs à 100 % : plus probablement une **convention de saisie** (valeur par défaut « 1 ») qu'une réalité de marché — *hypothèse non démontrée*, à confirmer auprès de l'acheteur (CADA/contact).

## 5. Causes documentées dans la littérature (sources, non propres à DECP)
- **Cour des comptes européenne, rapport spécial 28/2023** : la part des procédures à soumissionnaire unique dans l'UE est passée de 23,5 % (2011) à 41,8 % (2021) ; facteurs : critères de sélection/spécifications trop restrictifs, marchés de niche, concentration du marché. https://www.eca.europa.eu/ECAPublications/SR-2023-28/SR-2023-28_FR.pdf
- **la Cour & Lykke (CBS, Copenhague)**, analyse TED 2009-2022 : secteurs les plus touchés = consommables médicaux et médicaments ; un SPMC attire presque toujours une seule offre ; autres causes : exigences (langue, géographie, délais) ou collusion. https://research-api.cbs.dk/ws/portalfiles/portal/115539822/la_cour_lykke_public_procurement_procedures_acceptedversion.pdf
- **Commission européenne** (tableau de bord, via un tiers) : France 22 % en 2024 (> seuil de 20 % « rouge »), UE 28 % — périmètre différent (marchés au-dessus des seuils UE, hors accords-cadres et hors procédure adaptée) donc **non comparable** à nos 24,6 %.

## 6. Conclusion prudente
Un taux élevé n'est ni illégal ni une preuve de favoritisme. D'après les champs DECP : (a) la procédure sans concurrence explique 5 cas sur 40 ; (b) pour le reste, le motif est sectoriel (santé, informatique, petits lots de travaux) ou lié à la qualité de saisie ; (c) **le motif réel (exclusivité, urgence, cahier des charges verrouillé) n'est pas dans DECP** — il faudrait consulter les rapports de présentation des marchés (demande CADA ciblée) pour trancher acheteur par acheteur.
