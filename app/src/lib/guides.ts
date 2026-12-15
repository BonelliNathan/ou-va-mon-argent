// Calculs et formats communs aux trois pages guides (/ou-vont-mes-impots/, /dette-publique/, /a-quoi-sert-la-tva/).
// Aucun chiffre ici : tout vient de simulateur.json, faq-chiffres.json, tva.json (scripts data/*/build_*.py).
import { frNum } from './format.ts';
import type { Simulateur } from './budget.ts';

export const NB = '\u00a0';
/** « 100 € » : la base des « sur 100 € de dépense » (valeur de référence, pas une donnée). */
export const SUR_CENT = `${frNum(100)}${NB}€`;
export const mdEur = (n: number, d = 1) => `${frNum(n, d)}${NB}Md€`;
export const eur = (n: number, d = 0) => `${frNum(n, d)}${NB}€`;
export const pct = (n: number, d = 0) => `${frNum(n, d)}${NB}%`;

type DepensePublique = NonNullable<Simulateur['depense_publique']>;
export type Part = { code: string; nom: string; md: number; pct: number };

const parts = (lignes: { code: string; nom: string; md: number }[], total: number): Part[] =>
  lignes.map((l) => ({ ...l, pct: (100 * l.md) / total })).sort((a, b) => b.md - a.md);

/** Les dix fonctions de la dépense publique, de la plus grosse à la plus petite, avec leur part du total. */
export const partsParFonction = (dp: DepensePublique): Part[] => parts(dp.fonctions, dp.total_md);
/** Les quatre acteurs qui dépensent (État, opérateurs, collectivités, Sécurité sociale), avec leur part du total. */
export const partsParSecteur = (dp: DepensePublique): Part[] => parts(dp.secteurs, dp.total_md);
export const partDe = (liste: Part[], code: string): Part => {
  const p = liste.find((x) => x.code === code);
  if (!p) throw new Error(`Code absent des données : ${code}`);
  return p;
};

/** « 2026-Q2 » → « 2e trimestre 2026 ». */
export function trimestre(periode: string): string {
  const [annee, t] = periode.split('-Q');
  return `${t}${t === '1' ? 'er' : 'e'}${NB}trimestre ${annee}`;
}

/** « 2026-12-04 » → « 4 décembre 2026 ». */
export function dateFr(iso: string): string {
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export type LigneTva = { code: string; libelle: string; meur: number; part_pct: number };
const REGROUPEMENTS: { libelle: string; codes: string[] }[] = [
  { libelle: 'Impôt sur le revenu', codes: ['11'] },
  { libelle: 'TVA (nette)', codes: ['16'] },
  { libelle: 'Impôt sur les sociétés et assimilés', codes: ['13', '13 bis', '13 ter', '13 quater'] },
  { libelle: 'Enregistrement, timbre et autres taxes indirectes', codes: ['17'] },
  { libelle: 'Taxes sur l’énergie (accises)', codes: ['15'] },
  { libelle: 'Autres impôts, moins les remboursements', codes: ['12', '14', '18'] },
];
/** Les lignes de l'état A regroupées en six lignes lisibles ; chaque ligne de l'état A est utilisée une fois et une seule. */
export function regrouperRecettesEtat(lignes: LigneTva[]): { libelle: string; meur: number; pct: number }[] {
  const utilisees = REGROUPEMENTS.flatMap((g) => g.codes);
  if (utilisees.length !== lignes.length || lignes.some((l) => !utilisees.includes(l.code))) throw new Error('Lignes de l’état A non regroupées');
  return REGROUPEMENTS.map((g) => {
    const l = lignes.filter((x) => g.codes.includes(x.code));
    return { libelle: g.libelle, meur: l.reduce((a, x) => a + x.meur, 0), pct: l.reduce((a, x) => a + x.part_pct, 0) };
  });
}
