// Répartition d'un montant d'impôt selon le budget général de l'État (LFI 2026, crédits de paiement).
// Méthode (docs/methode-mon-argent.md) : convention de prorata. Un euro d'impôt est réparti comme l'ensemble des
// dépenses du budget général, hors mission « Remboursements et dégrèvements » (ce sont des impôts rendus,
// pas des dépenses). En réalité, aucune recette n'est affectée à une dépense précise.

export type MissionCP = { nom: string; cp: number };
export type Simulateur = {
  meta: { extrait_le: string; note: string };
  budget: { titre: string; loi: string; source_url: string; fichier_url: string; unite: string; missions: MissionCP[]; total_etat_b: number };
  population: { valeur: number; date: string; statut: string; source: string; source_url: string };
  change: { usd_pour_1_eur: Record<string, number>; serie: string; source: string; source_url: string };
  /** Toutes les administrations publiques (Insee, COFOG, tableau 3.307), en milliards d'euros. */
  depense_publique?: { annee: number; titre: string; source: string; source_url: string; fichier_url: string; unite: string; total_md: number;
    secteurs: { code: string; nom: string; md: number }[]; fonctions: { code: string; nom: string; md: number }[]; dette_md: number };
  /** Exécution 2025 (PLRG 2025, annexe 1) : crédits votés en LFI 2025 et dépenses constatées, en euros. */
  execution_2025?: { titre: string; source: string; source_url: string; fichier_url: string; unite: string; missions: { nom: string; vote: number; depense: number }[] };
};

export const HORS_CHAMP = 'Remboursements et dégrèvements';
export const MISSION_APD = 'Aide publique au développement';
export const MISSION_ECOLE = 'Enseignement scolaire';
export const MISSION_DETTE = 'Engagements financiers de l’État';
export const MISSION_POUVOIRS = 'Pouvoirs publics';

/** Libellés courts pour le ticket (le nom officiel reste affiché au survol et dans le tableau). */
const COURT: Record<string, string> = {
  'Engagements financiers de l’État': 'Charge de la dette (engagements financiers)',
  'Écologie, développement et mobilité durables': 'Écologie, transports, énergie',
  'Solidarité, insertion et égalité des chances': 'Solidarité, insertion, égalité',
  'Travail, emploi et administration des ministères sociaux': 'Travail et emploi',
  'Recherche et enseignement supérieur': 'Recherche, universités',
  'Agriculture, alimentation, forêt et affaires rurales': 'Agriculture, alimentation',
  'Administration générale et territoriale de l’État': 'Préfectures, administration',
};
export const court = (nom: string) => COURT[nom] ?? nom;

export type Part = { nom: string; cp: number; part: number; montant: number };

export function missionsNettes(s: Simulateur): MissionCP[] {
  return s.budget.missions.filter((m) => m.nom !== HORS_CHAMP);
}
export function totalNet(s: Simulateur): number {
  return missionsNettes(s).reduce((a, m) => a + m.cp, 0);
}
/** Répartit `montant` (€) au prorata des crédits de paiement, du plus gros au plus petit. */
export function repartir(s: Simulateur, montant: number): Part[] {
  const tot = totalNet(s);
  return missionsNettes(s)
    .map((m) => ({ nom: m.nom, cp: m.cp, part: m.cp / tot, montant: (montant * m.cp) / tot }))
    .sort((a, b) => b.cp - a.cp);
}
export function partDe(s: Simulateur, nom: string, montant: number): number | null {
  const m = missionsNettes(s).find((x) => x.nom === nom);
  return m ? (montant * m.cp) / totalNet(s) : null;
}
/** Montant en M USD courants converti en euros au taux annuel moyen BCE de l'année, puis par habitant. */
export function usdVersEurParHabitant(s: Simulateur, mUsd: number, annee: string): { mEur: number; parHab: number; taux: number } | null {
  const taux = s.change.usd_pour_1_eur[annee];
  if (!taux) return null;
  const mEur = mUsd / taux;
  return { mEur, parHab: (mEur * 1e6) / s.population.valeur, taux };
}
