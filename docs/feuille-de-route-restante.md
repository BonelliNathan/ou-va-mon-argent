# Feuille de route restante — dépenses publiques FR

*Clôture fenêtre 2h · 3 déc. 2026 · America/Bogota. Pas de chiffres inventés.*

## 1. Béton (déjà dans le dépôt, réutilisable)

| Bloc | Preuve locale | Fiabilité |
|---|---|---|
| Budget État LFI 2026 par mission | `data/vue-ensemble.json` → `budget` | vérifié |
| APU / COFOG + international APD | idem `apu`, `international` | vérifié / partiel selon ligne |
| Communes OFGL + CIC | connecteurs `ofgl`, `cic` ; extrait 44 & 23 | vérifié |
| Marchés DECP + Nantes open data + Megalis | `decp`, `nantes_marches`, `megalis` | vérifié (échantillon) |
| Art. 37 inventaire employeurs | `data/salaires/art37_*.json` | partiel (CSV MEN/Intérieur non parsés) |
| CRC / achats (extraits) | `data/crc/rapports_achats.json` | vérifié sur pièces citées |
| Protection sociale DREES + ONDAM PLFSS | `protection_sociale`, onglet Santé | vérifié |
| **Tarifs GHS ATIH 2025/2026 (€)** | `data/sante/ghs/` (zip officiel + extract JSON) | vérifié (tarif unitaire, pas masse) |
| Niches fiscales PLF 2026 Budget vert | `depenses_fiscales` | vérifié (agrégats) |
| Opérateurs (jaune / PAP) | `operateurs` | vérifié (top montants) |
| Storytelling Nantes vs Noth | `data/storytelling/nantes_vs_noth_ofgl_2024.json` + onglet HTML | vérifié |
| Catalogue | `SOURCES.md` / `sources.json` (**113** + GHS à fusionner) | — |
| Digues | `docs/challenge-voix-haute.md` | append-only |

Connecteurs **OK** : ofgl, cic, decp, hatvp, sirene, point_indice, paris_subventions, ccomptes, loire_atlantique, nantes_marches, megalis, protection_sociale, depenses_fiscales, operateurs, ameli, **ghs** (nouveau).

Connecteurs **KO** (sans contournement) : **ugap** (TLS EOF), **oecp** (403).

## 2. Besoin CADA (doctrine déjà documentée)

Voir `docs/cada-chorus-et-prix-unitaires.md`.

- Dump Chorus / mandats ligne à ligne État → occultations répétées (201803461, etc.).
- Prix unitaires marchés (bordereaux) → occultation commerciale fréquente (CADA 20221455, 20231923, 202400320, 20237174).
- Factures / grand livre communal pièce par pièce → plutôt CADA locale (mairie) que nationale.
- **Ne pas** promettre un « prix au stylo » open data : la digue est solide.

Modèles de demande : déjà dans le doc CADA. Prochaine action humaine : déposer 1–2 CADA ciblées (ex. Nantes art. 21841 détail ; un marché Megalis single-bid).

## 3. Backend / pipeline plus tard (hors fenêtre 2h)

1. **Jointure séjour×tarif MCO** : ScanSanté volumes × `ghs_pub_*.json` + coefficients géo / EXB-EXH → estimation masse € (doc méthodologique obligatoire).
2. **Damir / Medic'AM** : dumps mensuels CNAM (Go/parquet), pas seulement la fiche data.gouv.
3. **Parser art.37** CSV MEN / Intérieur (encodages, colonnes variables).
4. **Rebuild propre** : synchroniser `tools/index.template.*` + `tools/build_vue.py` avec les onglets Pass 4–6 (aujourd’hui `index.html` / `vue-ensemble.json` sont en avance sur les templates).
5. **Connecteur `ghs`** branché dans `connectors/__main__.py` + refresh annuel à la campagne ATIH.
6. **Simulateur** : sortir du stub IR/CSG/TVA (disclaimer déjà affiché) ou le retirer.
7. **UI** : perf (JSON embarqué ~70 ko+), tests smoke headless, accessibilité onglets.
8. **Aucun push public** ; secrets / cookies interdits ; pas de contournement TLS/403.

## 4. Trous ouverts (priorisés)

1. Masse € hospitalière nationale dérivée (GHS×activité) — méthode + QA.
2. Prix unitaires / factures — CADA.
3. UGAP catalogue tarifs — miroir officiel ou abandon documenté.
4. Couverture DECP départementale fine (44 trop maigre hors Nantes).
5. Salaires individuels / grilles complètes hors art.37 PDF.
6. Niches : relecture colonnes PLF VM CSV (headers `empty*`).

## 5. Fichiers à ouvrir en premier

- `index.html`
- `SOURCES.md` / `sources.json`
- `docs/challenge-voix-haute.md`
- `docs/feuille-de-route-restante.md` (ce fichier)
- `docs/cada-chorus-et-prix-unitaires.md`
