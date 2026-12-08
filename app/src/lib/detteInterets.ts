// Choix de l'exécution du budget de l'État comparée aux intérêts Eurostat (bloc « Ce que coûte la dette chaque année »).

type BudgetEtat = { annee: number; statut: string };

/** Exécution la plus récente du budget de l’État (statut « exécuté »), choisie par son statut et non par une année écrite en dur. */
export function derniereExecution<T extends BudgetEtat>(budget: T[]): T | undefined {
  return budget.filter((b) => b.statut === 'exécuté').sort((a, b) => b.annee - a.annee)[0];
}
