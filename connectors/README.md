# Connecteurs — récupération locale des données

Objectif : **pas d'agent IA en live**. Des modules Python (stdlib + `urllib`) tirent les jeux publics vers `data/raw/` (horodatés) et `data/` (normalisés). Une petite API locale optionnelle sert ces fichiers.

## Usage

```bash
cd /workspace/depenses-etat
python3 -m connectors list
python3 -m connectors ofgl --since 2024
python3 -m connectors decp            # dernier mois consolidé (lourd)
python3 -m connectors all --since 2024
```

Rapport de la dernière exécution : `data/raw/connectors_last_run.json`.

## API locale (optionnelle)

```bash
python3 api/serve.py   # http://127.0.0.1:8765/
```

Ne pas exposer sur Internet. Sert `data/**/*.json` en lecture seule.

## Catalogue

| Source | Endpoint | Limite / fréquence | Licence | Statut au 3 déc. 2026 |
|---|---|---|---|---|
| `ofgl` | data.ofgl.fr Opendatasoft | Pagination; maj semi-annuelle | LO 2.0 | OK (échantillon + totaux) |
| `decp` | static.data.gouv.fr JSON consolidé | Fichiers 50 Mo–1 Go; mensuel | LO | OK (mois téléchargé + analyse) |
| `hatvp` | hatvp.fr/livraison/opendata/liste.csv | Hebdo approx. | LO | OK |
| `sirene` | recherche-entreprises.api.gouv.fr | **429** si trop rapide (~1 req/s) | LO | OK partiel |
| `point_indice` | data.gouv CSV | Rare (dernier changement 2023-07) | LO | OK |
| `paris_subventions` | opendata.paris.fr | Régulier | LO | OK |
| `ccomptes` | ccomptes.fr | TLS/PDF | — | **KO** souvent |
| `ugap` | ugap.fr | Pas d'API ; TLS KO ; CADA occultation prix unitaires | — | **KO** |
| `protection_sociale` | DREES comptes PS | CSV prestations | LO | OK |
| `depenses_fiscales` | PLF Budget vert | DF ~88 Md€ | LO | OK |
| `operateurs` | PAP opérateurs | subventions | LO | OK |
| `megalis` | data.gouv Mégalis DECP | meta + JSON annuels | LO | OK |
| `nantes_marches` | data.nantesmetropole.fr | counts marchés | LO | OK |
| `ghs` | ATIH campagne MCO/HAD | ZIP CSV ghs_pub | arrêté | OK |
| `ameli` | Open Damir meta | resources list | LO | OK |
| `loire_atlantique` | OFGL+Nantes (44) | live check | LO | OK |
| `cic` | data.economie.gouv.fr CIC 2025 | ~35k communes | LO | OK (échantillon) |
| `oecp` | economie.gouv.fr/daj/... | 403 ; absent de data.gouv | — | **KO** |

## Ce que DECP ne donne pas

Le prix unitaire d'une chaise. Seulement le **montant du marché** (souvent un accord-cadre). Pour un prix ligne : mandats/grand livre communal publié, factures via CADA, ou catalogue UGAP (non ouvert).

## RBE (bénéficiaires effectifs)

Accès restreint (INPI). Le connecteur `sirene` ne tente pas le RBE.
