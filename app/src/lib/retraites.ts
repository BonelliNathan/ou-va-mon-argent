// Calculs du simulateur pédagogique de la page Retraites. Tous les paramètres viennent de src/data/retraites.json
// (data/retraites/build_retraites.py) : taux Urssaf, plafond de la Sécurité sociale, rendements réels historiques.
import data from '../data/retraites.json' with { type: 'json' };

type Cotisations = typeof data.cotisations_simulateur;
export type Scenario = 'prudent' | 'median' | 'optimiste';
export const SCENARIOS: Scenario[] = ['prudent', 'median', 'optimiste'];
type Fenetres = typeof data.bourse.scenarios_par_duree_ans;

/** Nombre de plafonds qui bornent la tranche 2, lu dans son libellé (« entre 1 et 8 plafonds »). */
export function plafondsTranche2(c: Cotisations = data.cotisations_simulateur): number {
  const m = c.tranche_2.match(/et (\d+) plafonds/);
  if (!m) throw new Error('Libellé de la tranche 2 illisible : ' + c.tranche_2);
  return Number(m[1]);
}

/** Cotisations retraite d'une année (salarié, employeur, total) pour un salaire brut annuel. */
export function cotisationsRetraite(brutAnnuel: number, c: Cotisations = data.cotisations_simulateur) {
  const t1 = Math.min(Math.max(brutAnnuel, 0), c.pass_annuel_euros);
  const t2 = Math.min(Math.max(brutAnnuel - c.pass_annuel_euros, 0), (plafondsTranche2(c) - 1) * c.pass_annuel_euros);
  const part = (taux: { tranche_1_pct: number; tranche_2_pct: number }) => (t1 * taux.tranche_1_pct + t2 * taux.tranche_2_pct) / 100;
  const salarie = part(c.salarie);
  const employeur = part(c.employeur);
  return { salarie, employeur, total: salarie + employeur };
}

/** Capital accumulé en versant la même somme (en euros d'aujourd'hui) à la fin de chaque année, au rendement réel r. */
export function capitalAccumule(versementAnnuel: number, rendementReel: number, annees: number): number {
  if (annees <= 0) return 0;
  if (rendementReel === 0) return versementAnnuel * annees;
  return versementAnnuel * ((1 + rendementReel) ** annees - 1) / rendementReel;
}

/** Rente annuelle constante qui consomme le capital en n années, le reste continuant de rapporter r. */
export function renteAnnuelle(capital: number, rendementReel: number, annees: number): number {
  if (annees <= 0) return 0;
  if (rendementReel === 0) return capital / annees;
  return capital * rendementReel / (1 - (1 + rendementReel) ** -annees);
}

/** Fenêtre historique (20, 30 ou 40 ans) la plus proche de la durée d'épargne. */
export function dureeDeReference(annees: number, fenetres: Fenetres = data.bourse.scenarios_par_duree_ans): keyof Fenetres {
  const durees = Object.keys(fenetres) as (keyof Fenetres)[];
  return durees.reduce((best, d) => (Math.abs(Number(d) - annees) < Math.abs(Number(best) - annees) ? d : best), durees[0]);
}

/** Rendements réels annuels (en fraction) des trois scénarios pour une durée d'épargne. */
export function rendements(annees: number, fenetres: Fenetres = data.bourse.scenarios_par_duree_ans): Record<Scenario, number> {
  const f = fenetres[dureeDeReference(annees, fenetres)];
  return { prudent: f.prudent_pct / 100, median: f.median_pct / 100, optimiste: f.optimiste_pct / 100 };
}

/** « 2000-08 » → { annee: 2000, mois: 8 } ; position en années décimales pour les courbes. */
export function anneeDecimale(aaaamm: string): number {
  const [a, m] = aaaamm.split('-').map(Number);
  return a + (m - 1) / 12;
}
