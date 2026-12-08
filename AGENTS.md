# Consignes pour les agents (Cursor, Claude, Copilot, etc.)

Projet perso de Nathan Bonelli : « Où va mon argent », site statique qui montre où vont les dépenses publiques, avec des chiffres sourcés et un simulateur personnel.
Site en ligne : https://bonellinathan.github.io/ou-va-mon-argent/ (chaque push sur `main` publie via GitHub Pages).

## À lire avant toute modification
1. `docs/LIGNE-DIRECTRICE.md` : les attentes de Nathan (produit, données, design, méthode, pièges déjà rencontrés). **Obligatoire.**
2. `docs/DESIGN-SYSTEM.md` et `docs/anti-ai-slop.md` : identité « ticket de caisse », tokens, composants. Ne pas inventer un autre style.
3. `SOURCES.md` : feuille de route et fiche de chaque source (lien, test, date, fiabilité). À mettre à jour à chaque nouvelle donnée.
4. `docs/audit-2026-12-06.md` : infos manquantes et pistes classées.
5. `docs/PROCHAINES-TACHES.md` : ce qui est en cours.

## Règles non négociables
- **Aucun chiffre inventé.** Chaque montant affiché : source, année, mention de fiabilité si doute. Pas de source ⇒ pas de chiffre (dire ce qui manque).
- Données produites par des scripts reproductibles (`data/<thème>/build_*.py` → JSON dans `app/src/data/` ou `app/public/`), pas recopiées à la main. Scraping en dernier recours.
- Pages sur des personnes nommées (députés) : faits sourcés uniquement, ton neutre, chaque indicateur accompagné d'une ligne factuelle sur ce qu'il mesure et ne mesure pas. Pas de jugement.
- Français clair : définir chaque terme (`app/src/lib/termes.ts`), introduire la notion avant le graphique, info-bulles propres à chaque ligne. Mode simple d'abord, détaillé ensuite.
- Mobile d'abord (tester 360 px), rien ne déborde, aucun à-coup de mise en page ni de clic. Clair et sombre. `prefers-reduced-motion` respecté.
- Git : travailler sur une branche, jamais de force push ni de réécriture d'historique. Fusion sur `main` = publication publique : seulement avec l'accord de Nathan.
- Rien de payant (aucune API ou service facturable) sans accord explicite.

## Règle données : invariants obligatoires
Origine : audit du 8 décembre 2026 (total DET2 faux sur 38 trimestres, top 12 des niches trié par ligne, « dispositifs » comptés en lignes). Aucun de ces défauts n'était testé.
- Chaque `build_*.py` appelle `data/lib/invariants.py` avant d'écrire son JSON ; une violation arrête le build.
- `part_egale_partie_sur_total` sur **chaque** ligne, jamais seulement la dernière.
- `cles_uniques` sur toute entité affichée ou classée : agréger par identifiant (code, id) **avant** de trier ou de compter.
- `unite_de_comptage` : tout décompte affiché déclare « lignes » ou « entites », et le libellé dit la même chose.
- `somme_egale_total` quand des parts sont censées faire un total.
- Aucun nombre ni année en dur dans les `.tsx` et `routes.ts` : le test de `npm test` l'interdit ; une exception se justifie dans sa liste.
- Un défaut déjà en ligne se corrige directement sur `main` (accord de Nathan du 8 décembre 2026).

## Avant chaque livraison (depuis `app/`)
```bash
npm test
npm run build
node scripts/a11y-check.mjs && node scripts/a11y-check.mjs --dark
npm run check:acoups
npm run check:visual
```
Tout doit être vert. Faire des captures mobile et ordinateur, les regarder, corriger ce qui cloche, recommencer.

## API locale
`python3 api/serve.py` → http://127.0.0.1:8765/ (lecture seule, locale, ne pas exposer). Toute nouvelle donnée doit aussi y avoir son endpoint, documenté dans la docstring et le README.
