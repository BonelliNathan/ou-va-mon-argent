# App — « Où va mon argent »


## Design system
Voir **[docs/DESIGN-SYSTEM.md](../docs/DESIGN-SYSTEM.md)** (obligatoire avant toute modification visuelle).

## Stack
Vite · React 19 · TypeScript · graphes en barres faits maison (HTML + CSS)

## Modes
- **Simple** : barres empilées par focus (Afrique, Maghreb, Ukraine, PSE) + régions ; survol = explication ; clic = zoom.
- **Détaillé** : table filtrable des 142 pays, agrégats, Maghreb, Ukraine hors APD, Israel/Palestine, pointeurs fichiers.

## Lancer
```bash
cd app
npm install
npm run dev
```
Ouvrir http://localhost:5173

## Données
`public/aide-app.json` (copie de `../data/aide-app.json`). Ne pas inventer de chiffres : régénérer depuis `data/` / OCDE.
