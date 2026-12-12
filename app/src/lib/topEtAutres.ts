// Graphiques en barres du mode simple : garder les plus grosses lignes, regrouper le reste dans « Autres ».
// Aucun montant n'est écrit ici : la somme du reste est toujours calculée à partir des données.
import { frNum } from './format.ts';

/** Nombre de lignes gardées quand la liste est trop longue. */
export const LIGNES_VISIBLES = 5;
/** Une liste de cette taille (ou moins) reste telle quelle : regrouper ne simplifierait rien. */
export const LIGNES_SANS_REGROUPEMENT = 6;

export type TopEtAutres<T> = {
  /** Les plus grosses lignes, de la plus grande à la plus petite. */
  principales: T[];
  /** Les lignes regroupées (vide si la liste est courte). */
  autres: T[];
  /** Somme des lignes regroupées : à n'afficher que si elles sont additives. */
  sommeAutres: number;
};

/** Trie par valeur décroissante, garde les `n` premières et somme le reste. Ne regroupe pas une liste courte. */
export function topEtAutres<T>(items: readonly T[], n: number, valeur: (item: T) => number): TopEtAutres<T> {
  const triees = [...items].sort((a, b) => valeur(b) - valeur(a));
  if (triees.length <= Math.max(n, LIGNES_SANS_REGROUPEMENT)) return { principales: triees, autres: [], sommeAutres: 0 };
  const autres = triees.slice(n);
  return { principales: triees.slice(0, n), autres, sommeAutres: autres.reduce((somme, item) => somme + valeur(item), 0) };
}

/** Libellé de la ligne de regroupement : « Autres (7) », ou « Autres missions (7) » avec un nom. */
export function libelleAutres(nombre: number, nom = ''): string {
  return `Autres${nom ? ` ${nom}` : ''} (${nombre})`;
}

/** Mention sous un graphique non additif : « et 7 autres acheteurs ». */
export function texteEtAutres(nombre: number, singulier: string, pluriel: string): string {
  return nombre > 1 ? `et ${nombre} autres ${pluriel}` : `et ${nombre} autre ${singulier}`;
}

/** « soit 21 € par habitant » à partir d'un montant déjà ramené à l'habitant. */
export function texteParHabitant(eurosParHabitant: number): string {
  return `soit ${frNum(eurosParHabitant, 0)}\u00a0€ par habitant`;
}

/** Idem à partir d'un montant en euros et d'une population ; null sans population (aucune population n'est inventée). */
export function soitParHabitant(montantEuros: number, population: number | null | undefined): string | null {
  if (!population || population <= 0) return null;
  return texteParHabitant(montantEuros / population);
}
