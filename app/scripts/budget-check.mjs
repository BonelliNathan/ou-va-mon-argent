// Budget de taille par fichier de la page : échoue si un script ou une feuille de style dépasse son plafond (octets gzip).
// Lancé à la fin de `npm run build`. Les plafonds sont dans perf-budget.json (taille actuelle + petite marge) ; un fichier sans plafond
// propre est limité à "defaut". Pour relever un plafond : le justifier dans le commit (ce qui a grossi, pourquoi).
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';

const racine = path.resolve(import.meta.dirname, '..');
const dossier = path.join(racine, 'dist', 'assets');
const budget = JSON.parse(readFileSync(path.join(racine, 'perf-budget.json'), 'utf8'));
const hoteDeMesure = ['127.0.0.1:4262', 'localhost:4262'];

const nomDeBase = (fichier) => fichier.replace(/-[A-Za-z0-9_-]{8}\.(js|css)$/, '.$1').replace(/\.js$/, '');
const rapport = [];
let echecs = 0;
for (const fichier of readdirSync(dossier).filter((f) => /\.(js|css)$/.test(f))) {
  const contenu = readFileSync(path.join(dossier, fichier));
  const gzip = gzipSync(contenu, { level: 9 }).length;
  const nom = nomDeBase(fichier);
  const plafond = budget.fichiers[nom] ?? budget.defaut;
  const ok = gzip <= plafond;
  if (!ok) echecs++;
  rapport.push({ nom, gzip, plafond: budget.fichiers[nom] ? plafond : `${plafond} (défaut)`, ok });
  if (process.env.VITE_FORCE_TRACK !== '1' && hoteDeMesure.some((h) => contenu.includes(h))) {
    console.error(`ÉCHEC : ${fichier} contient le serveur de réception d'un build de mesure, dans un build qui doit être publié.`);
    echecs++;
  }
}
console.table(rapport.sort((a, b) => b.gzip - a.gzip).slice(0, 12));
for (const r of rapport.filter((x) => !x.ok)) console.error(`ÉCHEC : ${r.nom} pèse ${r.gzip} octets gzip, plafond ${r.plafond}.`);
if (echecs) process.exit(1);
console.log(`Budget respecté (${rapport.length} fichiers).`);
