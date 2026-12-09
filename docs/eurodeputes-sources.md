# Sources — eurodéputés français

Lecture du 8 décembre 2026. Rien de ce fichier n'est encore affiché sur le site. Chaque montant ci-dessous a été relu dans le document cité. Un montant non relu n'est pas écrit.

Le texte des mesures d'application est le texte consolidé EUR-Lex `02024D02814` (EN, visé au 1er janvier 2027). EUR-Lex indique que cette consolidation est un outil de documentation sans effet juridique. Le texte authentique est le Journal officiel. Les montants portent le marqueur de l'acte qui les a introduits. Fiabilité : partiel, jusqu'à l'ouverture de l'acte modificatif lui-même.

Décision de base : Bureau du 11 septembre 2023, JO C 2814 du 26 avril 2024, CELEX `32024D02814`.

## 1. Les 81 sièges et les élus en fonction

| Indicateur | Source | Format | Mise à jour | Relevé le 8 décembre 2026 |
|---|---|---|---|---|
| Nombre de sièges attribués à la France | Décision (UE) 2023/2061 du Conseil européen, 22 septembre 2023, article 3. https://eur-lex.europa.eu/eli/dec/2023/2061/oj | Journal officiel | Une fois par législature | 81 représentants pour 2024-2029 |
| Élus en fonction | API open data, `GET /api/v2/meps/show-current`, filtre `country-of-representation=FR`. https://data.europarl.europa.eu/api/v2/meps/show-current | JSON-LD | Continue (mandat en cours) | 715 députés européens en fonction, dont 80 identifiants distincts pour la France |
| Mandats terminés et entrants | `show-outgoing` et `show-incoming`, puis la fiche `/api/v2/meps/{id}` | JSON-LD | Continue | Voir les dates ci-dessous |
| Groupe européen | Champ `api:political-group` de la liste | Texte de l'API | Continue | Comptage des 80 : PfE 29, S&D 13, Renew 12, The Left 9, PPE 6, Verts/ALE 5, ECR 4, NI 1, ESN 1. Somme 80 |
| Parti national | Fiche détaillée, classification `NATIONAL_POLITICAL_GROUP`, puis `GET /api/v2/corporate-bodies/{id}` | JSON-LD | Continue | L'endpoint organisme répond (essai sur `7035`, qui est un groupe, pas un parti) |
| Photo | Champ image de la fiche détaillée | JPEG | Avec la fiche | La fiche `22858` pointe vers `https://www.europarl.europa.eu/mepphoto/22858.jpg` |

Licence de l'API : CC BY 4.0. Plafond annoncé : 500 requêtes en 5 minutes sur le même endpoint.

Dates de mandat relues sur les fiches, rôle `MEMBER_PARLIAMENT`, organe `org/ep-10` (10e législature, à partir du 16 juillet 2024) :

- Sylvie Josserand et Gaëtan Dussausaye : fin le 26 septembre 2024.
- Séverine Werbrouck et Christophe Bay : début le 27 septembre 2024, sans date de fin dans le flux entrant.
- Laurent Castillo, identifiant `256921` : début le 16 juillet 2024, fin le 26 septembre 2026.
- Brice Hortefeux, identifiant `5565` : membre de la 10e législature depuis le 8 octobre 2026 (fiche `/api/v2/meps/5565`, mandat `MEMBER_PARLIAMENT` sur `org/ep-10`).
- Le détail des sorties et entrées, appariées par ordre de dates, est dans le bloc « mouvements » généré par le script en fin de document.

Pièges :

- La clé est l'identifiant MEP, jamais le nom.
- 81 est le nombre de sièges de la décision 2023/2061. 80 est le nombre d'identifiants en fonction dans l'API ce jour-là. Le script ne doit pas écrire « 81 élus » tant que le 81e identifiant n'est pas dans l'API. L'écart se dit : un siège de la décision n'a pas de titulaire dans `show-current`.
- Le parti national et le groupe européen sont deux classifications. L'API nomme le groupe « The Left », « NI », « PfE », « ESN », pas les libellés français du prompt.
- Le repli XML `https://www.europarl.europa.eu/meps/fr/full-list/xml` n'a pas été téléchargé. Les pages HTML du site du Parlement répondent 403 à un GET simple. On ne contourne pas ce refus.

## 2. Rémunération et moyens

Page « about meps » (`https://www.europarl.europa.eu/meps/fr/about/meps`) : HTTP 403 le 8 décembre 2026. Le salaire brut en euros, le net après impôt européen et la phrase sur l'impôt français complémentaire n'ont pas été lus. Ils ne sont pas écrits. L'article 10 du Statut, qui fixe le salaire, n'a pas été ouvert (l'URL EUR-Lex essayée a répondu 404). L'article 74 des mesures d'application renvoie l'impôt au règlement (CEE, Euratom, CECA) n° 260/68, selon l'article 12 du Statut. Cet article 12 n'a pas été ouvert.

Montants relus dans le texte consolidé :

| Poste | Article | Montant relu | Marqueur | Nature |
|---|---|---|---|---|
| Frais généraux forfaitaires | 44(2) | 4 950 EUR par mois | acte de base, pas de marqueur d'amendement sur cet alinéa | Versé au député, forfait |
| Indemnité journalière sur le territoire de l'Union | 24(2) | 359 EUR par jour de présence attestée | M5, CELEX `32026D00685` | Forfait de présence, pas un salaire |
| Plafond d'assistance parlementaire | 29(4) | 32 072 EUR par mois à compter du 1er juillet 2025 | M4, CELEX `32025D06778` | Dépenses prises en charge par le Parlement |
| Voyages supplémentaires | disposition qui précède l'article 23, §1 | 5 638 EUR par an au maximum | M5 | Plafond de remboursement, pas une somme versée d'office |
| Déplacement d'un président de commission | même bloc, M5 | 5 008 EUR par an au maximum, sur autorisation du président | M5 | Plafond, pas un revenu |

Indexation, article 73 : le Bureau peut indexer chaque année les montants des articles 24(2) et 44(2), au plus à hauteur de l'inflation annuelle de l'Union en octobre de l'année précédente, publiée par Eurostat. Le plafond d'assistance (article 29(4)) suit l'indice commun des rémunérations des fonctionnaires, avec un effet possible au 1er juillet. Le texte consolidé visé au 1er janvier 2027 affiche encore 4 950. Avant de l'afficher, le script relit la dernière décision d'indexation. S'il n'y en a pas de plus récente dans le JO, il garde 4 950 et cite l'article 73.

Règles relues, sans montant en euros :

- Les frais généraux sont un forfait (article 43(2)), payés directement au député (article 45(1)), sur un compte dédié où le Parlement ne verse rien d'autre (article 47(1)). Le député en a seul la responsabilité (article 47(2)). Documenter l'usage et le publier sur la fiche est un choix du député (article 47(3)), pas une obligation. Page de transparence du Parlement, lue : https://www.europarl.europa.eu/at-your-service/fr/transparency/general-expenditure-allowance (contrôle volontaire, article 11(2) du règlement).
- Moitié du mois si le mandat commence après le 15 (article 44(3)). Moitié de l'indemnité pendant trois mois après la fin, si le mandat a duré au moins six mois et que la personne n'est pas réélue (article 44(4)).
- L'enveloppe assistants n'est pas un revenu. Le Parlement paie des dépenses réellement engagées, liées au seul mandat (article 29(1) et (2)). Au moins 40 % du plafond annuel est réservé aux assistants accrédités. Le reste ne dépasse pas 60 %. Les prestations de services ne dépassent pas 20 % (article 30(11)). Quatre assistants accrédités et dix assistants locaux au maximum (article 30(9)). Les noms sont publiés, avec une possibilité de retrait décidée par le secrétaire général (article 30(8)).
- Voyages dans l'État d'élection, article 23 : plafond de 24 allers-retours avion, train ou bateau par année civile, et 26 000 km en voiture pour un élu en France. Ce sont des plafonds, pas des sommes perçues. Le remboursement exige les justificatifs (article 11).
- Indemnité de fin de mandat : elle existe (articles 48 et 49), à compter du premier jour du mois qui suit la fin des fonctions. Son montant est renvoyé à l'article 13 du Statut, non ouvert. Pas de chiffre.
- Pension de vieillesse : au moins une année complète de mandat, à vie, à partir du mois qui suit les 63 ans (article 52). Le taux est renvoyé à l'article 14 du Statut, non ouvert. Pas de chiffre.
- Pension d'invalidité, article 56 : 3,5 % du salaire de l'article 10 par année complète, au minimum 35 % de ce salaire, au maximum 70 %. Le salaire de référence n'ayant pas été lu, aucun euro n'en est déduit.

Fréquence : revalorisation possible chaque année (article 73). Le script relit le texte consolidé et le dernier marqueur, il ne fige pas l'année dans le composant.

## 3. Votes, présence, activité

| Indicateur | Source prévue | Ce qui a été testé le 8 décembre 2026 |
|---|---|---|
| Votes par appel nominal | Annexes des procès-verbaux, type `VOTE_ROLLCALL_PLENARY`, API réunions : https://data.europarl.europa.eu/api/v2/meetings | `GET /meetings` répond 200. Le XML deviné `PV-10-2026-11-25-RCV` répond 404 sur l'URL de distribution essayée, et 403 sur `europarl.europa.eu/doceo`. Aucun vote individuel n'a été compté. |
| Registre de présence | `LIST_ATTEND_PLENARY`, fichier `PV-10-{date}-ATT` | Même essai : 403 sur doceo. Aucun registre parsé. |
| Corrections et intentions de vote | Annexe des appels nominaux | Non lue. La page officielle des votes dit qu'elles ne changent pas le résultat. À relire dans un procès-verbal avant de l'écrire. https://www.europarl.europa.eu/plenary/fr/votes.html |
| Activité (rapports, avis, questions, interventions, amendements) | Fiche activités ou API | Non appelée. Pas de volume. |
| Commissions, délégations, fonctions | Fiche détaillée, classifications `COMMITTEE_PARLIAMENTARY_STANDING`, `DELEGATION_PARLIAMENTARY`, rôles `CHAIR_VICE`, `QUAESTOR` | Vus sur la fiche 22858. Les libellés sont des identifiants d'organe : il faut l'appel `corporate-bodies`. |
| Présence en commission | — | Non publiée de façon exploitable par député dans ce qui a été lu. La page dira « non publié par le Parlement ». Aucune estimation. |

Règle de l'indemnité journalière, article 27, relue : elle est réduite de 50 % chaque jour où le député a été absent pour plus de la moitié des votes par appel nominal du jour, hors votes d'adoption de l'ordre du jour. Si la moitié n'est pas un entier, on arrondit à l'entier inférieur. Ce n'est pas la même règle que le remboursement des frais généraux (article 45(2) : absence d'au moins 50 % des jours de plénière sur l'année parlementaire du 1er septembre au 31 août, puis remboursement de 50 % des frais généraux de la période).

Congés : l'article 45(3) et (4) prévoit une excuse pour maladie, motif familial grave, mission autorisée, et pour une naissance (trois mois avant, six mois après, sur certificat). Cette excuse vise la présence aux réunions officielles pour les frais généraux. Elle n'a pas été relue comme une excuse automatique de l'article 27. Le script ne la transporte pas d'un article à l'autre.

HowTheyVote.eu n'est pas une source. Il pourra servir de recoupement après coup, jamais de chiffre affiché.

Piège : seuls les appels nominaux attribuent un vote à une personne. Un vote à main levée ou électronique sans appel n'a pas de ligne individuelle. Le coût par vote, plus tard, ne comptera que ces appels, avec la phrase demandée sur le travail en commission et en circonscription.

## 4. Déclarations

| Déclaration | Source | Statut |
|---|---|---|
| Intérêts privés, Parlement | PDF sur la fiche HTML de chaque député | Absente des clés JSON lues sur `/meps/{id}`. Pas de scraping tant qu'une URL stable n'est pas dans l'open data. Si elle manque, la page le dit. |
| HATVP | `https://www.hatvp.fr/livraison/opendata/liste.csv` (déjà le connecteur `hatvp`, Licence Ouverte) | Le fichier est la source demandée. Le rattachement à un identifiant MEP n'a pas été testé. Un homonyme ne suffit pas. Sans clé commune, la ligne se dit « non rattachée », elle n'est pas inventée. Affichage prévu, comme `/deputes/` : une ligne par année, sans patrimoine. |

## 5. Contribution française au budget de l'Union

Ne pas recalculer. Lien vers la page déjà en ligne : `/europe/`, données `app/src/data/europe.json`, Jaune budgétaire. Le bloc existe dans `Recap.tsx` et `Simulateur.tsx`.

## 6. Points restant à documenter

1. Barème de salaire 2026 : pas encore publié au Journal officiel au 9 décembre 2026. Les mois depuis le 1er juillet 2026 sont comptés au barème de 2025 (C/2025/6564).
2. Impôt de l'État d'élection : il peut s'ajouter au net européen ; il n'est pas chiffré.
3. Le 81e siège n'est pas vacant : Christophe Grudler (identifiant 197557) est dans `show-current`, mais sa fiche ne porte sur `org/ep-10` que le rôle `MEMBER` (sans `represents`), pas `MEMBER_PARLIAMENT`. Le script accepte ce rôle pour les élus de `show-current`, et vérifie que la liste des élus en fonction du JSON est identique à celle de l'API.

<!-- mouvements:debut (généré par data/eurodeputes/build_eurodeputes.py) -->
Mouvements de sièges de la législature, générés le 2026-12-09 :

| Sortie | Fin du mandat | Entrée | Début du mandat |
|---|---|---|---|
| Gaëtan Dussausaye | 2024-09-26 | Christophe Bay | 2024-09-27 |
| Sylvie Josserand | 2024-09-26 | Séverine Werbrouck | 2024-09-27 |
| Marie-Pierre Vedrenne | 2025-10-11 | Jérémy Decerle | 2025-10-12 |
| Laurent Castillo | 2026-09-26 | Brice Hortefeux | 2026-10-08 |

Sorties : 4. Entrées : 4. Élus en fonction : 81. Sièges de la décision 2023/2061 : 81. Sièges sans titulaire dans l’API : 0.

Les lignes apparient sorties et entrées dans l’ordre des dates : c’est un ordre chronologique, pas une preuve que l’entrant a été élu pour remplacer nommément le sortant. Si le nombre de sièges sans titulaire est positif alors que chaque sortie a une entrée, l’écart ne vient pas d’un remplacement manquant : l’API ne donne pas de titulaire pour ce siège.
<!-- mouvements:fin -->
