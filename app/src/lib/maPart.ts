// « Ta part » : l'impôt sur le revenu de la personne, lu dans l'adresse (?impot=… ou réponses du simulateur),
// gardé le temps de la visite (sessionStorage) et réparti comme le budget de l'État (docs/methode-mon-argent.md).
// Calcul dans le navigateur ; seules des tranches partent vers la mesure d'audience. Montants arrondis à l'euro.
import { partDe, type Simulateur } from './budget.ts';
import { depuisParams, estVue, simuler } from './questionnaire.ts';

const CLE = 'ovma-impot';
export type Stockage = Pick<Storage, 'getItem' | 'setItem'>;

/** Impôt (€ par an) décrit par une adresse : ?impot=2000, ou calculé à partir des réponses du simulateur. null si absent ou nul. */
export function impotDepuisRecherche(search: string): number | null {
  const r = depuisParams(search);
  if (!r || (r.impot == null && !estVue('revenu', r))) return null;
  const ir = simuler(r, 'simple').res.ir;
  return Number.isFinite(ir) && ir > 0 ? Math.round(ir) : null;
}

function stockageSession(): Stockage | null {
  try { return typeof sessionStorage === 'undefined' ? null : sessionStorage; } catch { return null; }
}

export function impotMemorise(stockage: Stockage | null = stockageSession()): number | null {
  try {
    const n = Number(stockage?.getItem(CLE));
    return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  } catch { return null; }
}

export function memoriserImpot(impot: number, stockage: Stockage | null = stockageSession()): void {
  if (!(impot > 0)) return;
  try { stockage?.setItem(CLE, String(Math.round(impot))); } catch { /* stockage indisponible */ }
}

/** L'adresse d'abord (et on la mémorise), sinon ce qui a été mémorisé pendant la visite. */
export function impotCourant(search: string, stockage: Stockage | null = stockageSession()): number | null {
  const url = impotDepuisRecherche(search);
  if (url != null) { memoriserImpot(url, stockage); return url; }
  return impotMemorise(stockage);
}

export type PartMission = { nom: string; montant: number };

/** Part d'impôt de chaque mission demandée, arrondie à l'euro. Les missions absentes des données sont omises. */
export function partsMissions(sim: Simulateur, impot: number, noms: string[]): PartMission[] {
  return noms.flatMap((nom) => {
    const brut = partDe(sim, nom, impot);
    return brut == null ? [] : [{ nom, montant: Math.round(brut) }];
  });
}

/** Ajoute ?impot= à un chemin interne sans paramètre ; un lien qui en a déjà garde les siens. */
export function avecImpot(chemin: string, impot: number | null): string {
  if (!impot || chemin.includes('?')) return chemin;
  const [base, ancre] = chemin.split('#');
  return `${base}?impot=${Math.round(impot)}${ancre ? `#${ancre}` : ''}`;
}
