// Ce que le simulateur envoie à la mesure d'audience : des tranches et des comptes, jamais un montant exact ni une réponse libre.
// Fonctions pures, testées par suiviSimulateur.test.ts.
import { brutPourNetAnnuel } from './impot.ts';
import { statutDe, type ModeSim, type Reponses } from './questionnaire.ts';
import { TRANCHE_INCONNUE, trancheImpot, trancheRevenu } from './tranches.ts';

const MOIS_PAR_AN = 12;

/** Revenu brut mensuel de la personne : brut saisi, net converti en brut, ou chiffre d'affaires annuel d'un micro-entrepreneur ÷ 12. */
export function revenuBrutMensuel(r: Reponses): number | null {
  if (statutDe(r) === 'ae') return typeof r.aeCa === 'number' ? r.aeCa / MOIS_PAR_AN : null;
  if (typeof r.revenu !== 'number') return null;
  return r.revenuNet ? brutPourNetAnnuel(r.revenu * MOIS_PAR_AN) / MOIS_PAR_AN : r.revenu;
}

/** Nombre de réponses « Je ne sais pas ». */
export const nombreNsp = (r: Reponses): number => Object.values(r).filter((v) => v === 'nsp').length;

export function proprietesSoumission(r: Reponses, mode: ModeSim) {
  return {
    mode,
    revenu_tranche: trancheRevenu(revenuBrutMensuel(r)),
    statut: r.statut ?? TRANCHE_INCONNUE,
    situation: r.situation ?? TRANCHE_INCONNUE,
    nb_enfants: r.enfants ?? 0,
    nb_nsp: nombreNsp(r),
  };
}

export function proprietesResultat(r: Reponses, impotAnnuel: number | null) {
  return { revenu_tranche: trancheRevenu(revenuBrutMensuel(r)), impot_tranche: trancheImpot(impotAnnuel) };
}
