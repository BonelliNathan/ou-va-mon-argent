# Méthode : d’où viennent les chiffres

> Chaque chiffre du site vient d’un fichier public, avec sa source, sa date et sa fiabilité. Aucun chiffre n’est saisi à la main. Cette page explique comment chaque rubrique est calculée, et ce qu’elle ne dit pas.

Le code et les scripts sont publics : [dépôt GitHub](https://github.com/BonelliNathan/ou-va-mon-argent). Les fichiers sont téléchargeables sur la page [Données](/donnees/).

## Aide à l’étranger (aide publique au développement)

- **Source** : OCDE, base du Comité d’aide au développement, interrogée sans clé par l’API SDMX : tables DAC2A (versements par pays receveur), DAC3A (engagements) et DAC1 (canaux).
- **Mesure principale** : les **versements nets** d’aide publique au développement (APD) de la France en 2024 : versements bruts moins remboursements de prêts. Un net peut donc être négatif.
- **Unité** : millions de dollars US courants, car l’OCDE ne publie pas la table par pays en euros.
- **Par habitant** : montant 2024 converti en euros au taux annuel moyen de la Banque centrale européenne, puis divisé par la population INSEE au 1er janvier 2026. Résultat : environ 202 € par habitant.
- **Ce que l’APD contient** : des dons, des prêts, la part française de l’aide européenne et des organisations multilatérales, mais aussi des coûts dépensés en France (bourses d’étudiants, accueil des réfugiés).
- **Ce qu’elle ne contient pas** : l’aide militaire à l’Ukraine, présentée à part (hors APD) dans le mode détaillé, avec ses propres sources et limites.

## Marchés publics (offre unique)

- **Source** : données essentielles de la commande publique (DECP), jeu « decp-2022-marches-valides » publié sur data.economie.gouv.fr, année 2025.
- **Indicateur** : part des marchés attribués avec **une seule offre**, calculée seulement sur les marchés dont le nombre d’offres est connu.
- **Classement** : acheteurs ayant au moins 50 marchés à nombre d’offres connu. Un taux « robuste » exclut les petits marchés (moins de 40 000 €), les procédures sans mise en concurrence, les marchés subséquents et les centrales d’achat.
- **Limites** : une offre unique n’est **pas une preuve d’irrégularité** ; le motif n’est pas dans les données. Les montants déclarés sont souvent des plafonds d’accords-cadres : ils ne s’additionnent pas comme des dépenses.

## Prix unitaires

- **Source** : pièces de marchés publiées par les acheteurs (bordereaux de prix unitaires, devis), recopiées ou extraites de PDF publics. Chaque ligne renvoie à sa pièce.
- **Échantillon** : très petit (deux acheteurs avec prix unitaires, un panier sans prix unitaire). **Non statistique.**
- **Pourquoi ce n’est pas comparable** : années différentes sans indexation, bordereau d’accord-cadre contre devis ponctuel, gammes différentes, livraison et éco-contribution non homogènes.

## Simulateur « Où va mon argent ? »

Le simulateur est l'onglet **Mon argent** du site. Tu saisis ce que tu paies en impôt sur le revenu, ou ton salaire
brut avec ta situation, et le site montre comment ce montant se répartit entre les missions du budget de l'État.
**Tout est calculé dans le navigateur.** Aucune saisie n'est envoyée à un serveur. La mémorisation (`localStorage`, clé
`ovma-mon-argent`) n'a lieu que si la case « Se souvenir sur cet appareil » est cochée ; « Effacer » la supprime.

### 1. Le montant d'impôt retenu

Deux modes de saisie :

1. **« Je connais mon impôt »** : l'utilisateur recopie le montant « impôt sur le revenu net » de son avis d'impôt.
   Aucun calcul : le montant saisi est réparti tel quel.
2. **« J'indique mon salaire »** : estimation de l'impôt sur le revenu 2026 (sur les revenus 2025) à partir du salaire
   brut annuel, de la situation (seul ou couple marié/pacsé), du nombre d'enfants à charge et, pour une personne seule
   qui élève seule ses enfants, de la case T (parent isolé).

Étapes de l'estimation (code : `app/src/lib/impot.ts`, tests : `app/src/lib/impot.test.ts`) :

1. **Salaire brut → salaire imposable** : on retire les cotisations salariales du secteur privé (vieillesse plafonnée et
   déplafonnée, retraite complémentaire Agirc-Arrco, CEG, CET au-delà du plafond) et la CSG déductible. Hypothèse :
   salarié du privé. Mutuelle et prévoyance non prises en compte.
2. **Déduction forfaitaire de 10 %** pour frais professionnels, entre 509 € et 14 555 € par personne.
3. **Revenu net imposable du foyer**, divisé par le **nombre de parts** (quotient familial).
4. **Barème 2026** : 0 % jusqu'à 11 600 €, 11 % jusqu'à 29 579 €, 30 % jusqu'à 84 577 €, 41 % jusqu'à 181 917 €,
   45 % au-delà (par part).
5. **Plafonnement du quotient familial** : l'avantage lié aux demi-parts supplémentaires est plafonné à 1 807 € par
   demi-part (4 262 € pour les deux premières demi-parts d'un parent isolé).
6. Arrondi des droits à l'euro, puis **décote** pour les impôts modestes, puis **seuil de recouvrement** (61 € : en
   dessous, l'impôt n'est pas mis en recouvrement).

Les 29 tests unitaires reprennent les tableaux d'impôt de la brochure officielle (célibataire, couple avec et sans
enfants, parent isolé).

### Ce qui n'est pas estimé

- **TVA** : il n'existe pas de base officielle simple qui relie un revenu à la TVA payée par un foyer. La TVA n'est
  pas estimée ; l'interface le dit.
- **CSG et CRDS** sur le salaire : calculées et affichées à part, car elles vont à la Sécurité sociale et à la Cades,
  pas au budget général de l'État. Elles ne sont pas réparties.
- Autres revenus du foyer, réductions et crédits d'impôt, impôt sur la fortune immobilière, impôts locaux.

### 2. La répartition : une convention de prorata

> **Phrase de l'interface** : « Chaque euro d'impôt est réparti comme les dépenses du budget général voté pour 2026. »

Formule, pour une mission *m* :

```
part de m       = crédits de paiement de m / somme des crédits des missions retenues
ta part pour m  = ton impôt × part de m
```

- **Source** : loi n° 2026-103 du 19 février 2026 de finances pour 2026, **état B** (crédits de paiement par mission du
  budget général), 593 890 071 649 € au total.
- **Mission exclue : « Remboursements et dégrèvements »** (145 600 362 742 €). Ce sont des impôts rendus aux
  contribuables ou aux collectivités, pas une dépense publique. Il reste 31 missions, 448 289 708 907 €.
- Les programmes sont vérifiés par le script (`tools/build_simulateur.py`) : leur somme égale chaque mission.

Parts principales (crédits 2026) :

| Mission | Part |
|---|---|
| Enseignement scolaire | 19,99 % |
| Défense | 14,83 % |
| Engagements financiers de l'État (charge de la dette) | 13,46 % |
| Recherche et enseignement supérieur | 7,06 % |
| Solidarité, insertion et égalité des chances | 6,98 % |

### 3. Limites, dites dans l'interface

- **Convention** : en France, aucun impôt n'est affecté à une dépense précise (principe d'universalité budgétaire).
  La répartition montre « si ton impôt était réparti comme l'ensemble du budget ».
- **Périmètre** : le budget général de l'État ne couvre ni la Sécurité sociale ni les collectivités locales.
- **Voté, pas exécuté** : ce sont des crédits votés en loi de finances, pas des dépenses constatées.
- **« Ta part » sur les autres onglets** :
  - *Aide à l'étranger* : ta part de la mission budgétaire « Aide publique au développement ». L'APD au sens de
    l'OCDE (qui inclut des prêts et la part française du budget de l'UE) est plus large que cette mission.
  - *Marchés publics* : **non calculée**. Les montants DECP sont des plafonds d'accords-cadres et ne s'additionnent pas.
  - *Prix unitaires* : ta part de la mission « Enseignement scolaire », avec la précision que les chaises relevées
    sont achetées par des communes sur leur budget.

### 4. Par habitant (onglet Aide)

Aide 2024 en dollars convertie en euros au taux annuel moyen BCE de 2024, puis divisée par la population INSEE au
1er janvier 2026 : 15 073,83 M USD / 1,0824 $ pour 1 € = 13 926 M€, soit environ **202 € par habitant**.

### 5. Sources

Voir `data/simulateur/SOURCES.md` (fichiers téléchargés le 4 décembre 2026, avec URL).

| Donnée | Source |
|---|---|
| Budget général 2026, état B | Assemblée nationale, https://www.assemblee-nationale.fr/dyn/17/textes/l17t0227_texte-adopte-seance |
| Barème, décote, plafonnement | Brochure pratique IR 2026, https://www.impots.gouv.fr/www2/fichiers/documentation/brochure/ir_2026/pdf_som/21-calcul_impot_369a382.pdf ; CGI art. 197, https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053542636/2026-12-01 |
| Déduction de 10 % | https://www.service-public.gouv.fr/particuliers/vosdroits/F1989 |
| Cotisations salariales, CSG/CRDS | https://www.service-public.gouv.fr/particuliers/vosdroits/F2302 |
| Population | INSEE, https://www.insee.fr/fr/statistiques/5225246 |
| Taux de change | BCE, https://data.ecb.europa.eu/data/datasets/EXR/EXR.A.USD.EUR.SP00.A |
