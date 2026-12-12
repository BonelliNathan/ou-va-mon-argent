// Détection des nombres et des années écrits en dur dans les composants (.tsx) et dans routes.ts.
// Un chiffre en dur ne suit pas les données : quand le JSON change, le texte devient faux sans casser aucun test.
import fs from 'node:fs';
import path from 'node:path';

export type Occurrence = { fichier: string; valeur: string; ligne: number };

const ANNEE = String.raw`\b(?:19|20)\d{2}\b`;
const NOMBRE_AVEC_UNITE = String.raw`\d+(?:[ \u00a0\u202f.,]\d+)*\s?(?:Md€|M€|k€|€|%)`;
const MOTIF = new RegExp(`${ANNEE}|${NOMBRE_AVEC_UNITE}`, 'g');

/** Remplace les commentaires par des espaces, en gardant les numéros de ligne. */
/** Les entités d'espacement du JSX (« 28,4&nbsp;Md€ ») comptent comme une espace. */
function normaliserEspaces(source: string): string {
  return source.replace(/&nbsp;|&#160;|&#8239;/g, ' ');
}

function sansCommentaires(source: string): string {
  const blanc = (m: string) => m.replace(/[^\n]/g, ' ');
  return source
    .replace(/\/\*[\s\S]*?\*\//g, blanc)
    .replace(/(^|[^:'"`\\])\/\/[^\n]*/g, (m, prefixe: string) => prefixe + ' '.repeat(m.length - prefixe.length));
}

function fichiersCibles(racineSrc: string): string[] {
  const fichiers: string[] = [];
  const parcourir = (dossier: string) => {
    for (const nom of fs.readdirSync(dossier)) {
      const chemin = path.join(dossier, nom);
      if (fs.statSync(chemin).isDirectory()) parcourir(chemin);
      else if (chemin.endsWith('.tsx')) fichiers.push(chemin);
    }
  };
  parcourir(racineSrc);
  fichiers.push(path.join(racineSrc, 'routes.ts'));
  const libDir = path.join(racineSrc, 'lib');
  for (const nom of fs.readdirSync(libDir)) {
    if (!nom.endsWith('.ts') || nom.endsWith('.test.ts') || nom.startsWith('chiffresEnDur')) continue;
    fichiers.push(path.join(libDir, nom));
  }
  return fichiers.sort();
}

export function trouverChiffresEnDur(racineSrc: string): Occurrence[] {
  const occurrences: Occurrence[] = [];
  for (const chemin of fichiersCibles(racineSrc)) {
    const fichier = path.relative(path.dirname(racineSrc), chemin).split(path.sep).join('/');
    sansCommentaires(normaliserEspaces(fs.readFileSync(chemin, 'utf8'))).split('\n').forEach((ligne, i) => {
      for (const m of ligne.matchAll(MOTIF)) occurrences.push({ fichier, valeur: m[0].replace(/\s+/g, ' '), ligne: i + 1 });
    });
  }
  return occurrences;
}

export function compterParFichierEtValeur(occurrences: Occurrence[]): Map<string, number> {
  const compte = new Map<string, number>();
  for (const o of occurrences) {
    const cle = `${o.fichier} | ${o.valeur}`;
    compte.set(cle, (compte.get(cle) ?? 0) + 1);
  }
  return compte;
}
