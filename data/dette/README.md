# Détenteurs de la dette négociable de l'État

- Source : Banque de France, Webstat, jeu [DET2](https://webstat.banque-france.fr/fr/catalogue/det2/).
- Fichier brut : `raw/Webstat_Export_fr_DET2.csv` (export CSV long, français).
- Script : `python3 data/dette/build_dette.py` → `app/src/data/dette.json` et `app/public/dette.json`.

Aucun chiffre n'est saisi à la main. Pour retélécharger le CSV : depuis la page du catalogue, exporter le jeu en format long, puis le placer sous `raw/Webstat_Export_fr_DET2.csv` et relancer le script. L'API Webstat demande une clé gratuite ; elle n'est pas utilisée ici.
