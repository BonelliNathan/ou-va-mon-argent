# Sources — France et Union européenne

Chiffres de la page `/europe/`, relus le 4 décembre 2026 dans l’annexe au projet de loi de finances pour 2027 « Relations financières avec l’Union européenne » (Jaune budgétaire, 219 pages).

- **Document :** [PDF, Assemblée nationale](https://www.assemblee-nationale.fr/dyn/contenu/visualisation/1129751/file/13-Jaune%202027%20-%20Relations%20financi%C3%A8res%20avec%20l%27Union%20europ%C3%A9enne.pdf)
- **Copie locale :** `data/europe/jaune-2027-relations-ue.pdf` (sha256 `1b79637b3dbd8815875a1cd5751f32e477f7013ad6f862fd7690e98abee0ff1a`)
- **Texte extrait :** `data/europe/jaune.txt`
- **Données de la page :** `data/europe/europe.json` (copie utilisée par l’app : `app/src/data/europe.json`)
- **Population :** Insee, 69 082 000 habitants au 1er janvier 2026 (provisoire), déjà dans `simulateur.json`

Fiabilité : vérifié (chaque montant ci-dessous a été relu dans le PDF).

## Budget de l’UE 2026 (adopté)

| Chiffre | Valeur | Page | Extrait |
|---|---|---|---|
| Engagements | 192,8 Md€ | 177 | « Le compromis trouvé sur le budget UE 2026 prévoit un montant global de 192,8 Md€ en CE et de 190,1 Md€ en CP » |
| Paiements | 190,1 Md€ | 177 | idem |

La p. 142 donne environ 193,2 Md€ en engagements et 198,1 Md€ en paiements « sur la base du projet de budget rectificatif n° 2/2026 ». La page affiche le budget **adopté** (p. 177).

## Ce que la France verse

| Chiffre | Valeur | Page | Périmètre |
|---|---|---|---|
| Contribution nette 2025 | 25 865 M€ | 158 | Ligne « Ressources propres versées par la France », tableau « Solde net français de 2000 à 2025 ». Droits de douane inclus. Source du tableau : Commission, rapports financiers 2000-2025. **C’est ce montant qui est sur le ticket**, car c’est lui qui entre dans le solde. |
| PSR-UE voté 2026 (LFI) | 28 440 M€ | 149 et 177 | Prélèvement sur recettes au profit de l’UE, hors droits de douane depuis 2010 (définition p. 150). |
| PSR-UE exécuté 2024 | 22 276 M€ | 149 | Ligne « (a) PSR-UE ». La « contribution nette » du même tableau (PSR-UE + RPT − frais de perception) vaut 24 223 M€ en 2024. |

## Ce qui revient en France (2025, hors plan de relance)

| Chiffre | Valeur | Page |
|---|---|---|
| Total des retours | 16 391 M€ (texte : 16,4 Md€) | 63 (tableau) et 64 (texte) |
| Par habitant | 238,0 €, 21e rang | 64 et 199 (annexe 2) |
| Agriculture (PAC) | 9 512 M€ (texte : ≈ 9,4 Md€, « près de 57 % ») | 63 et 64 |
| Compétitivité | 2 894 M€ | 63 |
| Cohésion (2.a) | 1 955 M€ | 63 |
| Politiques internes (2.b) | 737 M€ | 63 |
| Dépenses administratives | 609 M€ | 63 |
| Frontières et migrations | 321 M€ | 63 |
| Sécurité et défense | 308 M€ | 63 |
| Instruments spéciaux | 29 M€ | 63 |
| Action extérieure | 26 M€ | 63 |

Le graphique de la page reprend ce tableau (p. 63), pas les rubriques du budget UE 2026 (montants 73,2 / 52,6 / 23,3 / 16,6 / 13,3 Md€ non retrouvés dans le texte).

## Solde net 2025 (hors NextGenerationEU)

| Méthode | Montant | % du RNB | Page |
|---|---|---|---|
| Comptable | −9 474 M€ (texte : −9,5 Md€) | −0,31 % | 157 (texte) et 158 (tableau) |
| Commission | −6 446 M€ (texte : −6,4 Md€) | −0,21 % | 157 et 158 |

Définitions : p. 156-157. Rang : 2e contributeur net en volume, derrière l’Allemagne (−21,8 Md€), devant les Pays-Bas (−6,8 Md€) et l’Italie (−6,2 Md€) (p. 157 et 159).

## Plan de relance (hors solde)

| Chiffre | Valeur | Page |
|---|---|---|
| Subventions perçues depuis 2021 | 34,2 Md€ | 89 (encadré n° 8) |
| Enveloppe (FRR + REPowerEU) | 40,3 Md€ | 87 et 89 |
| Dernière demande | 6,1 Md€ déposée le 26 juin 2026 | 89 |

Non compté dans le solde : financé par un emprunt commun, pas par les ressources propres annuelles (p. 157).

## « Ta part »

- Versée : contribution nette 2025 / population Insee = 25 865 M€ / 69 082 000 ≈ 374 €.
- Solde : (−9 474 M€) / 69 082 000 ≈ −137 €.
- Revenu par habitant affiché : **238 €**, chiffre officiel du Jaune (p. 64), pas le quotient Insee (qui donnerait 237 €).

## Non retenu

- Rubriques du budget UE 2026 (73,2 / 52,6 / 23,3 / 16,6 / 13,3 Md€) : absentes du texte ; le graphique p. 143 n’a pas de valeurs.
- 8,9 Md€ NGEU : non retrouvé.
