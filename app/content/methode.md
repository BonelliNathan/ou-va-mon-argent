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
- **Classement** : acheteurs ayant au moins 50 marchés à nombre d’offres connu. Un taux « robuste » exclut les petits marchés (moins de 40 000 €), les procédures sans mise en concurrence, les marchés subséquents et les centrales d’achat.
- **Limites** : une offre unique n’est **pas une preuve d’irrégularité** ; le motif n’est pas dans les données. Les montants déclarés sont souvent des plafonds d’accords-cadres : ils ne s’additionnent pas comme des dépenses.

## Prix unitaires

- **Source** : pièces de marchés publiées par les acheteurs (bordereaux de prix unitaires, devis), recopiées ou extraites de PDF publics. Chaque ligne renvoie à sa pièce.
- **Échantillon** : très petit (deux acheteurs avec prix unitaires, un panier sans prix unitaire). **Non statistique.**
- **Pourquoi ce n’est pas comparable** : années différentes sans indexation, bordereau d’accord-cadre contre devis ponctuel, gammes différentes, livraison et éco-contribution non homogènes.

## Mon argent : ce que tu saisis

L'onglet **Mon argent** répartit ton impôt sur le revenu entre les missions du budget de l'État.
**Tout est calculé dans le navigateur.** Rien n'est envoyé à un serveur. La mémorisation sur l'appareil (`localStorage`,
clé `ovma-mon-argent`) n'a lieu que si tu coches « Se souvenir sur cet appareil » ; « Effacer » la supprime.

- **« Je connais mon impôt »** : tu recopies le montant « impôt sur le revenu net » de ton avis d'impôt. Il est réparti tel quel.
- **« J'indique mon salaire »** : le site estime l'impôt 2026 (revenus 2025) à partir du salaire brut annuel, de la
  situation (seul ou couple marié/pacsé), des enfants à charge et de la case T (parent isolé).
- **« Essaie avec un profil »** : trois exemples remplissent le mode salaire (voir plus bas).
- **« Copier le lien de mon résultat »** : le lien contient seulement le montant de l'impôt (`/mon-argent/?impot=787`).
- **« Imprimer ou enregistrer en PDF »** : le ticket, le détail et les sources, sans menu.

## Mon argent : le calcul de l'impôt

Code : `app/src/lib/impot.ts` ; tests : `app/src/lib/impot.test.ts`.

1. **Salaire brut → salaire imposable** : on retire les cotisations salariales du privé (retraite de base et
   complémentaire) et la CSG déductible. Mutuelle et prévoyance ne sont pas comptées.
2. **Déduction de 10 %** pour frais professionnels, entre 509 € et 14 555 € par personne.
3. **Revenu net imposable du foyer**, divisé par le **nombre de parts**.
4. **Barème 2026**, par part : 0 % jusqu'à 11 600 €, 11 % jusqu'à 29 579 €, 30 % jusqu'à 84 577 €, 41 % jusqu'à
   181 917 €, 45 % au-delà.
5. **Plafonnement** de l'avantage des demi-parts : 1 807 € par demi-part (4 262 € pour les deux premières d'un parent isolé).
6. Arrondi à l'euro, **décote** pour les petits impôts, puis **seuil de 61 €** sous lequel rien n'est prélevé.

Les tests reprennent les tableaux d'impôt de la brochure officielle IR 2026.

## Mon argent : trois profils d'exemple

| Profil | Hypothèse | Impôt estimé |
|---|---|---|
| Seul, au Smic | 22 768 € brut par an (service-public.fr) | 0 € (décote) |
| Couple + 2 enfants | chacun au salaire médian du privé, 2 190 € net par mois (Insee 2024) | 787 € |
| Cadre, 80 000 € | 80 000 € brut par an, montant d'exemple | 10 890 € |

Les trois résultats concordent avec les tableaux de la brochure IR 2026 (détail : `docs/methode-mon-argent.md`).

## Mon argent : la répartition

> « Chaque euro d'impôt est réparti comme les dépenses du budget général voté pour 2026. »

Ta part pour une mission = ton impôt × (crédits de la mission ÷ crédits de toutes les missions retenues).

- **Source** : loi n° 2026-103 du 19 février 2026 de finances pour 2026, état B, 593 890 071 649 € au total.
- **Mission exclue** : « Remboursements et dégrèvements » (145 600 362 742 €), des impôts rendus, pas une dépense.
  Il reste 31 missions, 448 289 708 907 €.
- Plus gros postes : Enseignement scolaire 19,99 %, Défense 14,83 %, charge de la dette 13,46 %, Recherche et
  enseignement supérieur 7,06 %, Solidarité 6,98 %.

## Voté ou dépensé ? (mode Détaillé)

Le budget voté est une prévision. Pour la dernière année close, 2025, le mode Détaillé compare par mission les crédits
votés (loi de finances initiale) et les dépenses constatées (projet de loi relatif aux résultats de la gestion 2025,
annexe 1). Hors remboursements d'impôts : 434,1 milliards votés, 436,7 milliards dépensés (+0,6 %).

## Sur 100 € de dépense publique

L'État n'est qu'une partie de la dépense publique. En 2025, l'ensemble des administrations a dépensé 1 714 milliards
d'euros (Insee, comptes nationaux, tableau 3.307, dépenses consolidées) :

- **qui dépense** : Sécurité sociale 46 €, État et ses opérateurs 35 €, collectivités locales 19 € ;
- **pour quoi** : retraites, chômage, famille et aides sociales 42 €, santé 15 €, fonctionnement et intérêts de la
  dette 11 €, économie et transports 10 €, école 9 €, le reste 13 €.

Comptabilité nationale : le total de l'État (479 milliards) ne se compare pas terme à terme au budget voté du ticket.

## Ce qui n'est pas estimé

- **TVA** : la seule base officielle (part de la TVA dans le revenu, par tranche de niveau de vie, données 2011)
  demande des informations que le simulateur n'a pas. Un montant serait une fausse précision.
- **CSG et CRDS** : calculées et affichées à part ; elles vont à la Sécurité sociale et à la Cades. Leur répartition
  par branche attend les taux officiels 2026.
- Autres revenus, réductions et crédits d'impôt, impôt sur la fortune immobilière, impôts locaux.

## Limites

- **Convention** : aucun impôt n'est affecté à une dépense précise (principe d'universalité budgétaire). Le ticket montre
  « si ton impôt était réparti comme l'ensemble du budget ».
- **Périmètre** : le budget de l'État ne couvre ni la Sécurité sociale ni les collectivités locales.
- **« Ta part » sur les autres onglets** : *Aide* = mission « Aide publique au développement » (plus étroite que l'aide
  comptée par l'OCDE) ; *Marchés* = non calculée (les montants sont des plafonds) ; *Prix* = mission « Enseignement
  scolaire » (les chaises relevées sont achetées par des communes).

## Par habitant (onglet Aide)

Aide 2024 en dollars convertie au taux annuel moyen BCE de 2024, divisée par la population Insee au 1er janvier 2026 :
15 073,83 millions de dollars ÷ 1,0824 = 13 926 millions d'euros, soit environ **202 € par habitant**.

## Sources

Voir `data/simulateur/SOURCES.md` (fichiers téléchargés le 4 décembre 2026, avec URL).

| Donnée | Source |
|---|---|
| Budget général 2026, état B | Assemblée nationale, https://www.assemblee-nationale.fr/dyn/17/textes/l17t0227_texte-adopte-seance |
| Barème, décote, plafonnement | Brochure pratique IR 2026, https://www.impots.gouv.fr/www2/fichiers/documentation/brochure/ir_2026/pdf_som/21-calcul_impot_369a382.pdf ; CGI art. 197, https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053542636/2026-12-01 |
| Déduction de 10 % | https://www.service-public.gouv.fr/particuliers/vosdroits/F1989 |
| Cotisations salariales, CSG/CRDS | https://www.service-public.gouv.fr/particuliers/vosdroits/F2302 |
| Exécution 2025 | PLRG 2025, annexe 1, https://data.economie.gouv.fr/explore/dataset/projet-de-loi-relatif-aux-resultats-de-la-gestion-et-portant-approbation-des-comptes-de-lannee-plrg-2025/ |
| Dépense publique par fonction | Insee, tableau 3.307, https://www.insee.fr/fr/statistiques/8988847?sommaire=8988934 |
| Smic | service-public.fr, https://www.service-public.gouv.fr/particuliers/vosdroits/F2300 |
| Salaire médian | Insee Première n° 2079, https://www.insee.fr/fr/statistiques/8657156 |
| Population | INSEE, https://www.insee.fr/fr/statistiques/5225246 |
| Taux de change | BCE, https://data.ecb.europa.eu/data/datasets/EXR/EXR.A.USD.EUR.SP00.A |
