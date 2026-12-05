# Spécification : simulateur complet « tout ce que tu paies à la puissance publique »

**Statut : v3 (passe 2), 4 décembre 2026.** Les trous restants sont marqués « à confirmer » et repris en section 6.
Paramètres : `baremes-2026.json`. Cas chiffrés : `cas-tests.md` (script `tools/cas_tests.py`).

## 0. Ce qui avait été dit avant

- L'outil de recherche dans les transcripts n'a rien renvoyé (« This session has no record »). Je n'ai donc pas retrouvé
  les échanges antérieurs de Nathan sur la TVA.
- Dans le dépôt, `docs/methode-mon-argent.md` (« Ce qui n'est pas estimé ») explique pourquoi la TVA n'est **pas** estimée :
  la seule base officielle est le taux d'effort par décile (CPO 2015, données 2011), qui demande le décile du foyer.
  La FAQ du site reprend : « Plutôt que d'inventer un chiffre, le site ne l'estime pas ».
- **Conséquence pour la nouvelle version :** la TVA ne doit pas être déduite du revenu mais des **dépenses déclarées**
  (courses, resto, énergie, carburant, tabac…). C'est ce qui lève l'objection précédente.

## 1. Périmètre : trois blocs, affichés séparément

| Bloc | Qui paie | Exemples |
|---|---|---|
| A. Sur le travail | toi (retenues) | cotisations salariales, CSG/CRDS, IR |
| B. Sur le travail, part employeur | ton employeur « pour toi » | cotisations patronales − RGDU |
| C. Sur la consommation | toi, dans le prix | TVA, accises carburant, tabac, alcool |
| D. Sur le patrimoine | toi | taxe foncière, TH résidence secondaire, PFU / PS sur placements, revenus fonciers |

Affichage : « Ce que tu paies » = A + C + D ; « Ce que ton employeur verse pour toi » = B, sur une ligne à part, jamais
additionnée sans le dire. Option « tout compris (coût employeur) » en second niveau.

## 2. Logique de calcul

### 2.1 Brut → net → imposable → IR (salarié du privé)
1. Cotisations salariales = 0,40 % × brut + (6,90 % + 3,15 % + 0,86 %) × min(brut, PASS) + (8,64 % + 1,08 %) × T2
   + 0,14 % × min(brut, 8 PASS) si brut > PASS. (Déjà dans `app/src/lib/impot.ts`.)
2. CSG/CRDS = (9,2 % + 0,5 %) × 98,25 % × min(brut, 4 PASS).
3. Net = brut − 1 − 2.
4. Salaire imposable = brut − 1 − CSG déductible (6,8 %).
5. RNI = salaire imposable − abattement 10 % (509 € à 14 555 €).
6. IR = barème 2026 avec parts, plafonnement du quotient familial, décote, seuil 61 €.

### 2.2 Part employeur (B)
Cotisations patronales brutes (maladie 13 %, CSA 0,30 %, vieillesse 2,11 % + 8,55 % plafonnée, famille 5,25 %, chômage 4 %,
AGS 0,25 %, FNAL 0,10 % ou 0,50 %, formation/TA 1 %, AT/MP 2,08 % moyen, Agirc-Arrco employeur 4,72 % T1 / 12,95 % T2,
CEG employeur 1,29 % T1 / 1,62 % T2, CET employeur 0,21 % si brut > PASS) − RGDU 2026.
- **Changement 2026 :** les réductions de taux maladie (7 %) et famille (3,45 %) sont supprimées pour le cas général et
  intégrées à la RGDU (Urssaf, « Ce qu'il faut savoir au 1er janvier 2026 »). Elles ne subsistent que pour des cas
  particuliers (exonérations zonées, Lodeom, AAD, régimes spéciaux).
- RGDU : C = 0,02 + Tdelta × [½ × (3 × 21 876,40 / brut − 1)]^1,75, Tdelta = 0,3781 (< 50 salariés) ou 0,3821, plafonné à
  0,3981 / 0,4021 ; nulle à partir de 3 SMIC.
- Cotisations sur lesquelles la RGDU s'impute : maladie, vieillesse, FNAL, famille, CSA, retraite complémentaire
  obligatoire, chômage ; AT/MP dans la limite de 0,49 % de la rémunération.
- **Correction d'une erreur de la v1 :** avec les taux pleins 2026, la part employeur au SMIC n'est pas nulle. Au SMIC en
  vigueur (22 768 €), cotisations patronales brutes 10 076 €, RGDU 8 199 €, **reste 1 877 €**. Au SMIC du 1er janvier
  2026 (21 876 €), reste 973 € (RGDU 8 709 €, égal à l'exemple de service-public).

### 2.3 Consommation → TVA + accises (C)
TVA contenue dans un prix TTC = TTC × τ / (1 + τ).
- Courses alimentaires : 5,5 % (alcool dans les courses : 20 %).
- Restaurant : 10 %.
- Énergie du logement (abonnement gaz/électricité) : 5,5 % ; à confirmer pour la part accise électricité/gaz.
- Carburant : accise fixe par litre (gazole 0,6075 €, SP95-E5/SP98 0,6902 €) + TVA 20 % sur le prix TTC (qui inclut l'accise).
  Taxes par litre = accise + prix TTC / 6.
- Tabac : accise = max(55 % × prix + 73,30 €/1 000 cigarettes ; 381,90 €/1 000) + TVA 16,67 % du prix. Pour un paquet à
  12,43 € : accise 8,30 € + TVA 2,07 € = 10,37 € (83,5 %).
- Alcool : accise par hl selon catégorie (vin 4,19 €/hl ; bière > 2,8 % 8,24 €/hl/degré ; spiritueux 1 932,42 €/hl d'alcool
  pur + cotisation sécu 620,47 €/hlap) + TVA 20 %.
- Loyer : exonéré de TVA.
- Repère global : TVA ≈ 10,7 % de la consommation TTC des ménages (Ines 2016) ; utile pour une estimation par défaut
  quand l'utilisateur ne détaille pas ses postes.

### 2.4 Patrimoine (D)
- Taxe foncière : montant saisi, sinon moyenne DGFiP 2025 = 1 117 € par particulier propriétaire.
- TH résidence secondaire : montant saisi, sinon moyenne 2025 = 1 094 € par résidence secondaire (DGFiP Statistiques n° 52, octobre 2026).
- Placements : PFU 31,4 % (12,8 % IR + 18,6 % PS) ; assurance-vie et revenus fonciers : PS 17,2 % (la hausse LFSS 2026 à 18,6 % exclut l'assurance-vie, art. 12 / L. 136-8 IV CSS) ; PEA après 5 ans :
  PS 18,6 % seulement.
- Assurance-vie (gains rachetés, primes depuis le 27/09/2017, PFU) : moins de 8 ans 12,8 % ; 8 ans et plus : abattement 4 600 € (9 200 € couple) puis 7,5 %, ou 12,8 % si l'encours de primes dépasse 150 000 € (simplifié : toute la base à 12,8 %). Source : service-public F22414, impots.gouv.fr. « Je ne sais pas » à la question placements = 0.
- Revenus fonciers (location nue) : micro-foncier si loyers ≤ 15 000 €, abattement 30 % ; IR au barème + PS 17,2 % (service-public F1991, vérifié le 15 avril 2026).

## 3. Questions

### Mode SIMPLE (≤ 6 questions), chacune avec « Je ne sais pas / Passer »
| # | Question | Défaut si passé | Statut de la source |
|---|---|---|---|
| 1 | Ton salaire brut par mois (ou net) | salaire médian du privé 2024 : 2 190 € net/mois (Insee IP 2079, déjà dans le dépôt) | OK |
| 2 | Seul ou en couple ? Enfants ? | seul, 0 enfant (convention) | — |
| 3 | Courses par mois pour le foyer | ≈ 504 €/mois par ménage (192,8 Md€ d'alimentation 2025 / 31,883 M de ménages 2025) | nombre de ménages issu d'une source secondaire, à confirmer |
| 4 | Locataire ou propriétaire ? | 57,3 % de propriétaires (Insee, 1er janvier 2026) → défaut « propriétaire » ; si propriétaire, TF = 1 117 € | OK |
| 5 | Voiture ? Combien dépenses-tu en carburant par mois ? | si voiture : ≈ 129 €/mois par ménage (49,5 Md€ de carburants 2025 / 31,883 M de ménages, Insee Première n° 2110) ; si non : 0 | OK pour le montant ; moyenne sur tous les ménages, y compris sans voiture |
| 6 | Tu fumes ? Combien de paquets/semaine | 0 par défaut (convention, pour ne pas attribuer une dépense non déclarée) | — |

### Mode DÉTAILLÉ (profils)
- **Salarié** : brut, cadre/non-cadre (APEC, CET), taille de l'entreprise (FNAL, formation), mutuelle (à confirmer).
- **Fonctionnaire** : traitement indiciaire + primes ; pension 11,10 % sur le traitement, RAFP 5 % sur les primes
  (plafond 20 %) ; part employeur 82,28 % du traitement (à confirmer).
- **Auto-entrepreneur** : CA et activité (vente 12,3 %, services BIC 21,2 %, BNC 25,6 %, CIPAV 23,2 %), versement
  libératoire (1 / 1,7 / 2,2 %).
- **Propriétaire** : taxe foncière payée, résidence secondaire (TH).
- **Investisseur** : dividendes/intérêts (PFU 31,4 %), PEA (18,6 %), assurance-vie (17,2 %), revenus locatifs.
- **Consommation détaillée** : resto, énergie, carburant, tabac, alcool, autres achats (20 %).

## 4. Ce qui s'affiche comme estimation
- Tout le ticket porte « estimation » ; les valeurs par défaut sont marquées « moyenne nationale ».
- Sources cliquables par ligne.

## 5. Limites (à dire honnêtement)
- Pas de réductions/crédits d'impôt, pas d'aides (APL, prime d'activité) qui réduisent le prélèvement net.
- TVA : selon les dépenses déclarées ; les exonérations (loyers, santé remboursée, assurances, enseignement) = 0.
- Cotisations patronales : taux AT/MP moyen, versement mobilité ignoré, taille d'entreprise supposée.
- Impôts des entreprises (IS, CFE) répercutés dans les prix : non comptés, à mentionner.
- Données de consommation : comptes nationaux 2025 (agrégat), Budget de famille 2017 (dernière édition).

## 6. Auto-critique

- **Part employeur :** corrigée (taux pleins maladie/famille 2026). Reste à vérifier avec le simulateur URSSAF, surtout
  le traitement de la retraite complémentaire dans la RGDU et la formation/taxe d'apprentissage (risque de double compte
  de 0,68 point dans le tableau Urssaf).
- **TVA :** les cas tests ne comptent que la TVA des courses et du carburant. Le reste de la consommation (resto, énergie,
  biens à 20 %) manque : le « total payé par toi » est donc **sous-estimé**. Piste : une question « autres dépenses du
  mois » avec le taux effectif de 10,7 % (Ines 2016, données anciennes).
- **Moyennes par ménage :** calculées sur un nombre de ménages 2025 tiré d'une source secondaire (31,883 M). Le chiffre de
  l'alimentation inclut les boissons non alcoolisées mais pas la restauration.
- **Carburant :** le prix au litre (1,70 €) est une hypothèse, pas une source.
- **Fonctionnaire :** la contribution employeur de 82,28 % n'est vue que via des résultats de recherche.
- **Non couverts :** TSCA sur les assurances, accises électricité/gaz, cotisations des indépendants hors micro, IS
  répercuté dans les prix, aides sociales qui réduisent le prélèvement net.
- **Recoupement officiel :** aucun cas n'a été comparé aux simulateurs URSSAF ou impots.gouv.

## 7. Passe 2 : TVA sur toute la consommation (mode simple)

- **Structure** : consommation des ménages 2025 par poste COICOP (Insee, comptes nationaux, `sources/insee-conso-eff-fonction.xlsx`),
  chaque poste × taux de TVA applicable → taux effectif par poste (`tools/tva_structure.py`). Ensemble : 8,2 % de la
  consommation TTC, 9,6 % hors loyers imputés (repère Ines 2016 : 10,7 %).
- **Consommation totale estimée** = revenu disponible × (1 − taux d'épargne du quintile), taux d'épargne nette par
  quintile de niveau de vie (Insee Focus n° 338, 2022 : −29 / 0 / 6 / 10 / 27 %), interpolé selon le revenu disponible
  par unité de consommation.
- **Courses déclarées** : remplacent le poste alimentation ; le reste est réparti au prorata des autres postes.
- **Loyers imputés** (propriétaires) : comptés dans la consommation mais **sans TVA** et non payés ; les retirer de la
  « consommation payée » affichée.
- Détail des cas : `cas-tests.md`.

## 8. Autres prélèvements sur la consommation (passe 2)

| Prélèvement | Tarif 2026 | TVA sur l'accise ? | Ordre de grandeur |
|---|---|---|---|
| Accise électricité, ménages | 30,62 €/MWh (1er août 2026 – 31 janvier 2027) | oui, la TVA 20 % porte sur le prix accise comprise | ≈ 10,6 % d'une facture à ≈ 288 €/MWh TTC (à confirmer) |
| Accise gaz naturel | 16,66 €/MWh (même période) | oui | ≈ 8,1 % d'une facture à 206 €/MWh TTC (prix repère CRE, à confirmer) |
| Accise carburant (gazole) | 0,6075 €/l | oui | + TVA 0,27 €/l → ≈ 54 % du prix (1,619 €/l, moyenne 2025) |
| TSCA assurance habitation | 30 % (part incendie), 9 % (autres garanties) | pas de TVA sur l'assurance | non chiffré (prime moyenne non sourcée) |
| TSCA assurance auto | 33 % (RC obligatoire), 18 % (autres garanties) | pas de TVA | non chiffré |
| Alcool | vin 4,19 €/hl ; bière 5° : 0,41 €/l ; spiritueux 1 932 €/hl d'alcool pur + 620 €/hl cotisation sécu | oui, TVA 20 % | bouteille de vin 75 cl : 0,03 € ; bière 50 cl : 0,21 € ; spiritueux 70 cl à 40° : 7,15 € |

## 9. Ce qui n'est pas compté (à dire dans l'interface)

- **Impôts des entreprises répercutés dans les prix** : impôt sur les sociétés, CFE, CVAE résiduelle, taxes foncières
  des entreprises. Une partie finit dans les prix payés par les ménages ; aucune clé officielle simple pour l'attribuer.
- **Aides reçues** : prime d'activité, APL, allocations familiales, bourses… Elles réduisent le prélèvement net.
- Cotisations des indépendants hors micro-entreprise, mutuelle et prévoyance, IFI, droits de mutation, droits de succession.

### Proposition d'affichage des aides reçues (sans alourdir)
- **Pas de question dans le mode simple.** Le résultat affiche « Ce que tu paies : X € » et, en dessous, un lien discret
  « Tu touches des aides (prime d'activité, APL, allocations) ? ».
- Au clic, une seule question optionnelle : « Aides reçues par mois (total) », avec « Je ne sais pas » → 0 € (on ne
  devine pas une aide).
- Affichage : une ligne « Aides reçues : − Y € » puis « Solde : ce que tu paies − aides = Z € ». Le ticket principal
  reste inchangé ; le solde est un second chiffre, jamais mélangé au total.
- En mode détaillé : même champ, plus la possibilité de détailler par aide.

## 10. Doutes levés ou restants (passe 2)
- **Formation / apprentissage : levé.** CUFPA = 1,23 % (< 11 salariés) et 1,68 % (≥ 11) : les deux lignes Urssaf
  s'additionnent (CFP 0,55 / 1 % + taxe d'apprentissage 0,68 %).
- **Fonctionnaire : source officielle identifiée** (décret n° 2025-1341 du 26 décembre 2025, 82,28 %), mais Légifrance
  refuse le téléchargement (403) : lu via résultats de recherche.
- **Nombre de ménages : toujours pas de chiffre Insee direct 2025.** 31,883 M (source secondaire) ; recensement 2023
  31,275 M ; projection Insee 2025 31,300 M. Impact faible : seulement les valeurs par défaut « moyenne par ménage ».
- **Prix du gazole** : 1,619 €/l en moyenne 2025 (DGEC, via sites de reprise). En 2026 (janvier-septembre) ≈ 2,02 €/l :
  l'accise par litre est fixe, donc la part des taxes baisse quand le prix monte.
