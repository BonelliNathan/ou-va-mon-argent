// Page /eurodeputes/ : types et placement dans l'hémicycle. Données : src/data/eurodeputes.json.
import { rangsEquilibres, siegesHemicycle, type Siege } from './deputes';

export type VotesElu = { tenus: number; exprimes: number; pour: number; contre: number; abstention: number; part: number | null };
export type PresenceElu = { jours: number; presents: number; excuses: number; part: number | null; jours_votes: number; presents_registre: number };
export type DeclarationParlement = { date: string | null; titre: string | null; url: string | null };
export type LigneHatvpEuro = { annee: string; type: string | null; url: string };
export type Elu = {
  id: string; prenom: string; nom: string; photo: string | null;
  groupe: string; groupe_nom: string; parti: string | null;
  debut: string; fin: string | null; actif: boolean;
  fonctions: string[]; commissions: string[]; delegations: string[];
  votes: VotesElu; presence: PresenceElu; presence_commission: null;
  discours: number | null; declarations: DeclarationParlement[]; hatvp: LigneHatvpEuro[];
  cout_par_vote: number | null; remuneration_cumulee: number | null; mois_mandat: number | null;
};
export type GroupeEuro = { code: string; nom: string; couleur: string; n: number; part: number | null; ordre: number };

export const nomElu = (e: Elu) => `${e.prenom} ${e.nom}`;

/** Sièges de gauche à droite, un groupe après l'autre, les élus de chaque groupe dans l'ordre alphabétique. */
export function placerEuro(elus: Elu[], groupes: GroupeEuro[], total: number): (Elu | null)[] {
  const ordre = [...groupes].sort((a, b) => a.ordre - b.ordre);
  const actifs = elus.filter((e) => e.actif);
  const out: (Elu | null)[] = [];
  for (const g of ordre) {
    out.push(...actifs.filter((e) => e.groupe === g.code).sort((a, b) => a.nom.localeCompare(b.nom, 'fr') || a.prenom.localeCompare(b.prenom, 'fr')));
  }
  const sansGroupe = actifs.filter((e) => !ordre.some((g) => g.code === e.groupe));
  out.push(...sansGroupe);
  while (out.length < total) out.push(null);
  return out.slice(0, total);
}

export function hemicycleEuro(total: number): { sieges: Siege[]; rayon: number } {
  return siegesHemicycle(total, rangsEquilibres(total));
}
