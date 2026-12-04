# Méthode : « Où va mon argent ? » (simulateur)

Le simulateur est l'onglet **Mon argent** du site. Tu saisis ce que tu paies en impôt sur le revenu, ou ton salaire
brut avec ta situation, et le site montre comment ce montant se répartit entre les missions du budget de l'État.
**Tout est calculé dans le navigateur.** Aucune saisie n'est envoyée à un serveur. La mémorisation (`localStorage`, clé
`ovma-mon-argent`) n'a lieu que si la case « Se souvenir sur cet appareil » est cochée ; « Effacer » la supprime.

## 1. Le montant d'impôt retenu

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

### Profils d'exemple (« Essaie avec un profil »)

Trois boutons remplissent le mode salaire. Vérification le 4 décembre 2026 (tests dans `app/src/lib/impot.test.ts`) :

| Profil | Hypothèse et source | Revenu net imposable | Parts | Impôt |
|---|---|---|---|---|
| Seul, au Smic | 22 768,20 € brut par an, service-public.fr F2300 ; notre net (18 023 €) = net officiel (18 023,34 €) | 16 805 € | 1 | 0 € (décote) |
| Couple + 2 enfants | chacun 2 190 € net par mois, salaire médian du privé 2024 (Insee Première n° 2079), soit 33 199 € brut recalculé | 49 007 € | 3 | 787 € |
| Cadre, 80 000 € | 80 000 € brut, montant d'exemple | 59 288 € | 1 | 10 890 € |

Contrôle avec les tableaux officiels de la brochure IR 2026 :
- Seul : le tableau donne 0 € jusqu'à 17 213 € de revenu net imposable, donc 0 € pour 16 805 €. Cohérent.
- Couple + 2 enfants : le tableau donne 147 € à 45 000 € et 1 585 € à 54 000 €. 787 € tombe entre les deux, sur la même pente de décote. Cohérent.
- Cadre : le tableau donne 11 704 € à 62 000 €. Dans la tranche à 30 %, (62 000 − 59 288) × 0,30 = 814 €, et 11 704 − 814 = 10 890 €. Égal.

Le simulateur officiel d'impots.gouv.fr n'a pas été interrogé automatiquement : c'est un formulaire en ligne. Pour le
vérifier à la main, saisir les revenus nets imposables ci-dessus (avant la déduction de 10 % : 18 672 € ; 27 226 € ×2 ;
65 875 €) sur https://simulateur-ir-ifi.impots.gouv.fr/calcul_impot/2026/ .

### Partage et impression

- « Copier le lien de mon résultat » donne `/mon-argent/?impot=787` : le lien contient **seulement** le montant de
  l'impôt (arrondi à l'euro), ni salaire ni situation. Ouvrir ce lien n'efface rien de ce qui est mémorisé sur l'appareil.
- « Imprimer ou enregistrer en PDF » ouvre l'impression du navigateur ; la feuille garde le titre, le ticket, le détail
  par mission et les sources, sans menu ni formulaire.

### Ce qui n'est pas estimé

- **TVA** : pas d'estimation, décision revue le 4 décembre 2026. La seule base officielle trouvée est le « taux
  d'effort » de TVA par décile de niveau de vie (TVA payée / revenu disponible) : 12,5 % pour le 1er décile, 9,5 % à
  7,5 % du 2e au 9e, 4,7 % pour le 10e (rapport particulier du CPO, B. Boutchenik, 2015, modèle Ines sur l'enquête
  Budget de famille 2011, législation 2014 ; repris par la Cour des comptes en 2022). Pourquoi on ne l'utilise pas :
  (1) il faut le revenu disponible et le décile de niveau de vie du foyer, que le simulateur ne connaît pas (il part de
  l'impôt ou du salaire brut) ; (2) les données de consommation datent de 2011 ; (3) un taux moyen par décile
  cache de très grands écarts entre foyers (loyer, épargne, panier). Afficher un montant donnerait une fausse
  précision. Sources : https://www.ccomptes.fr/sites/default/files/EzPublish/20151216-rapport-Boutchenik-effets-redistributifs-de-la-TVA-.pdf ,
  https://www.ccomptes.fr/fr/documents/63327 (consultées le 4 décembre 2026).
- **CSG et CRDS** sur le salaire : calculées et affichées à part, car elles vont à la Sécurité sociale et à la Cades,
  pas au budget général de l'État. Elles ne sont pas réparties par branche. La clé officielle la plus récente trouvée
  (rapport à la Commission des comptes de la Sécurité sociale, tableau des taux d'affectation, années 2023 à 2025
  prévisionnelle : sur les revenus d'activité, 9,2 points = maladie 4,25, autonomie 2,08, Unédic 1,47, famille 0,95,
  Cades 0,45) ne couvre pas 2026, année où le FSV est fusionné dans la branche vieillesse et où la LFSS 2026 change
  la CSG sur le capital. À reprendre quand le rapport CCSS donnant les taux 2026 sera publié. Source :
  https://www.vie-publique.fr/files/rapport/pdf/299158.pdf (consultée le 4 décembre 2026).
- Autres revenus du foyer, réductions et crédits d'impôt, impôt sur la fortune immobilière, impôts locaux.

## 2. La répartition : une convention de prorata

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

## 3. Limites, dites dans l'interface

- **Convention** : en France, aucun impôt n'est affecté à une dépense précise (principe d'universalité budgétaire).
  La répartition montre « si ton impôt était réparti comme l'ensemble du budget ».
- **Périmètre** : le budget général de l'État ne couvre ni la Sécurité sociale ni les collectivités locales.
- **Voté, pas exécuté** : ce sont des crédits votés en loi de finances, pas des dépenses constatées. En mode
  Détaillé, un tableau « Voté ou dépensé ? » montre l'écart sur la dernière année close, 2025 : crédits de la LFI 2025
  et dépenses constatées par mission (PLRG 2025, annexe 1). Hors remboursements et dégrèvements : 434,1 Md€ votés,
  436,7 Md€ dépensés (+0,6 %). Ce tableau ne change pas le calcul de ta part.
- **« Ta part » sur les autres onglets** :
  - *Aide à l'étranger* : ta part de la mission budgétaire « Aide publique au développement ». L'APD au sens de
    l'OCDE (qui inclut des prêts et la part française du budget de l'UE) est plus large que cette mission.
  - *Marchés publics* : **non calculée**. Les montants DECP sont des plafonds d'accords-cadres et ne s'additionnent pas.
  - *Prix unitaires* : ta part de la mission « Enseignement scolaire », avec la précision que les chaises relevées
    sont achetées par des communes sur leur budget.

## 3 bis. Encart « L'État n'est qu'une partie » (sur 100 € de dépense publique)

Source : Insee, comptes nationaux 2025, tableau 3.307 (dépenses **consolidées** des administrations publiques : un
transfert d'une administration à une autre n'est compté qu'une fois). Année 2025, total 1 714,1 Md€. Le script vérifie
que la somme des sous-secteurs et la somme des 10 fonctions égalent le total.

| Qui dépense (2025) | Md€ | Sur 100 € |
|---|---|---|
| Sécurité sociale | 782,8 | 46 € |
| État (479,4) et ses opérateurs (124,0) | 603,5 | 35 € |
| Collectivités locales | 327,9 | 19 € |

À quoi (fonctions COFOG) : protection sociale 42 €, santé 15 €, services généraux (dont intérêts de la dette) 11 €,
affaires économiques 10 €, enseignement 9 €, le reste 13 €. Arrondis à l'euro par la méthode du plus fort reste,
pour que la somme fasse 100 €.

Limite : c'est la comptabilité nationale, pas la loi de finances. Le total « État » (479 Md€) n'est pas comparable
terme à terme aux 448 Md€ de crédits utilisés par le ticket (périmètre, dates d'enregistrement, consolidation).

## 4. Par habitant (onglet Aide)

Aide 2024 en dollars convertie en euros au taux annuel moyen BCE de 2024, puis divisée par la population INSEE au
1er janvier 2026 : 15 073,83 M USD / 1,0824 $ pour 1 € = 13 926 M€, soit environ **202 € par habitant**.

## 5. Sources

Voir `data/simulateur/SOURCES.md` (fichiers téléchargés le 4 décembre 2026, avec URL).

| Donnée | Source |
|---|---|
| Budget général 2026, état B | Assemblée nationale, https://www.assemblee-nationale.fr/dyn/17/textes/l17t0227_texte-adopte-seance |
| Barème, décote, plafonnement | Brochure pratique IR 2026, https://www.impots.gouv.fr/www2/fichiers/documentation/brochure/ir_2026/pdf_som/21-calcul_impot_369a382.pdf ; CGI art. 197, https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053542636/2026-12-01 |
| Déduction de 10 % | https://www.service-public.gouv.fr/particuliers/vosdroits/F1989 |
| Cotisations salariales, CSG/CRDS | https://www.service-public.gouv.fr/particuliers/vosdroits/F2302 |
| Dépense publique par fonction (COFOG) | Insee, tableau 3.307, https://www.insee.fr/fr/statistiques/8988847?sommaire=8988934 |
| Exécution 2025 (voté / dépensé) | PLRG 2025, annexe 1, https://data.economie.gouv.fr/explore/dataset/projet-de-loi-relatif-aux-resultats-de-la-gestion-et-portant-approbation-des-comptes-de-lannee-plrg-2025/ |
| Population | INSEE, https://www.insee.fr/fr/statistiques/5225246 |
| Taux de change | BCE, https://data.ecb.europa.eu/data/datasets/EXR/EXR.A.USD.EUR.SP00.A |
