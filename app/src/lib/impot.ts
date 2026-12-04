// Estimation de l'impôt sur le revenu 2026 (revenus 2025) et des prélèvements sur un salaire.
// Module pur, sans import : testé par `node --test` (src/lib/impot.test.ts).
// Sources (consultées le 4 déc. 2026) :
// - Barème, plafonnement du quotient familial, décote : CGI art. 197, rédaction issue de la loi n° 2026-103
//   du 19 février 2026 (LFI 2026), https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053542636/2026-12-01
//   et brochure pratique IR 2026, « Calcul de l'impôt », https://www.impots.gouv.fr/www2/fichiers/documentation/brochure/ir_2026/pdf_som/21-calcul_impot_369a382.pdf
// - Déduction forfaitaire de 10 % (min 509 €, max 14 555 € par personne, revenus 2025) :
//   https://www.service-public.gouv.fr/particuliers/vosdroits/F1989
// - Cotisations salariales du secteur privé et CSG/CRDS (taux 2026, plafond mensuel 4 005 €) :
//   https://www.service-public.gouv.fr/particuliers/vosdroits/F2302

export const BAREME_2026 = {
  annee_revenus: 2025,
  limites: [11600, 29579, 84577, 181917],
  taux: [0, 0.11, 0.3, 0.41, 0.45],
  plafond_demi_part: 1807,
  plafond_parent_isole: 4262, // 2 premières demi-parts d'une personne seule qui élève seule ses enfants (case T)
  decote: { seuil_seul: 1982, seuil_couple: 3277, forfait_seul: 897, forfait_couple: 1483, taux: 0.4525 },
  abattement: { taux: 0.1, min: 509, max: 14555 },
  seuil_recouvrement: 61,
} as const;

export const SALARIE_PRIVE_2026 = {
  pass_annuel: 4005 * 12, // plafond de la Sécurité sociale (4 005 € par mois)
  vieillesse_deplafonnee: 0.004,
  vieillesse_plafonnee: 0.069,
  agirc_t1: 0.0315,
  agirc_t2: 0.0864,
  ceg_t1: 0.0086,
  ceg_t2: 0.0108,
  cet: 0.0014,
  csg_total: 0.092,
  csg_deductible: 0.068,
  crds: 0.005,
  assiette_csg: 0.9825, // 98,25 % du brut, dans la limite de 4 plafonds, 100 % au-delà
} as const;

export type Situation = 'seul' | 'couple';

/** Nombre de parts : 1 (seul) ou 2 (couple) ; +0,5 pour chacun des 2 premiers enfants, +1 à partir du 3e ;
 *  +0,5 pour une personne seule qui élève seule ses enfants (case T). */
export function nombreDeParts(situation: Situation, enfants: number, parentIsole = false): number {
  const n = Math.max(0, Math.floor(enfants));
  let parts = situation === 'couple' ? 2 : 1;
  parts += Math.min(n, 2) * 0.5 + Math.max(0, n - 2);
  if (situation === 'seul' && parentIsole && n > 0) parts += 0.5;
  return parts;
}

/** Impôt du barème progressif pour un revenu et un nombre de parts (non arrondi). */
export function impotBareme(revenu: number, parts: number): number {
  const q = Math.max(0, revenu) / parts;
  const { limites, taux } = BAREME_2026;
  let impot = 0;
  let bas = 0;
  for (let i = 0; i < taux.length; i++) {
    const haut = i < limites.length ? limites[i] : Infinity;
    if (q > bas) impot += (Math.min(q, haut) - bas) * taux[i];
    bas = haut;
  }
  return impot * parts;
}

export type DetailIR = {
  revenuNetImposable: number;
  parts: number;
  impotBrut: number; // barème avec toutes les parts
  plafonne: boolean;
  impotApresPlafonnement: number;
  decote: number;
  impotAvantSeuil: number; // arrondi à l'euro, avant le seuil de recouvrement
  impot: number; // impôt dû (0 sous 61 €)
};

/** IR d'un foyer à partir de son revenu net imposable (après déduction de 10 %). */
export function calculIR(revenuNetImposable: number, situation: Situation, enfants: number, parentIsole = false): DetailIR {
  const B = BAREME_2026;
  const parts = nombreDeParts(situation, enfants, parentIsole);
  const base = situation === 'couple' ? 2 : 1;
  const impotBrut = impotBareme(revenuNetImposable, parts);
  // Plafonnement des effets du quotient familial (fiche de calcul, rubrique 6).
  let plafonne = false;
  let impotApresPlafonnement = impotBrut;
  const demiParts = Math.round((parts - base) * 2);
  if (demiParts > 0) {
    let avantageMax: number;
    if (situation === 'seul' && parentIsole && enfants > 0) {
      avantageMax = B.plafond_parent_isole + Math.max(0, demiParts - 2) * B.plafond_demi_part;
    } else {
      avantageMax = demiParts * B.plafond_demi_part;
    }
    const second = impotBareme(revenuNetImposable, base) - avantageMax;
    if (second > impotBrut) { plafonne = true; impotApresPlafonnement = second; }
  }
  // Les droits sont arrondis à l'euro avant la décote (règle qui reproduit les tableaux de la brochure).
  impotApresPlafonnement = Math.round(impotApresPlafonnement);
  // Décote.
  const d = B.decote;
  const seuil = situation === 'couple' ? d.seuil_couple : d.seuil_seul;
  const forfait = situation === 'couple' ? d.forfait_couple : d.forfait_seul;
  let decote = 0;
  if (impotApresPlafonnement < seuil) decote = Math.min(impotApresPlafonnement, Math.max(0, forfait - d.taux * impotApresPlafonnement));
  const impotAvantSeuil = Math.max(0, Math.round(impotApresPlafonnement - decote));
  const impot = impotAvantSeuil < B.seuil_recouvrement ? 0 : impotAvantSeuil;
  return { revenuNetImposable, parts, impotBrut, plafonne, impotApresPlafonnement, decote, impotAvantSeuil, impot };
}

/** Déduction forfaitaire de 10 % pour une personne. */
export function abattement10(salaireImposable: number): number {
  const a = BAREME_2026.abattement;
  if (salaireImposable <= 0) return 0;
  return Math.min(salaireImposable, Math.min(a.max, Math.max(a.min, salaireImposable * a.taux)));
}

export type DetailSalaire = {
  brut: number;
  cotisations: number; // retraite (base et complémentaire)
  csgDeductible: number;
  csgNonDeductible: number;
  crds: number;
  netImposable: number; // salaire imposable annuel estimé (avant déduction de 10 %)
};

/** Salarié du secteur privé, taux 2026 de service-public.fr (hors mutuelle et prévoyance, variables selon l'employeur). */
export function salaireVersImposable(brutAnnuel: number): DetailSalaire {
  const S = SALARIE_PRIVE_2026;
  const b = Math.max(0, brutAnnuel);
  const P = S.pass_annuel;
  const t1 = Math.min(b, P);
  const t2 = Math.max(0, Math.min(b, 8 * P) - P);
  let cot = S.vieillesse_deplafonnee * b + (S.vieillesse_plafonnee + S.agirc_t1 + S.ceg_t1) * t1 + (S.agirc_t2 + S.ceg_t2) * t2;
  if (b > P) cot += S.cet * Math.min(b, 8 * P);
  const assiette = S.assiette_csg * Math.min(b, 4 * P) + Math.max(0, b - 4 * P);
  const csgDeductible = S.csg_deductible * assiette;
  const csgNonDeductible = (S.csg_total - S.csg_deductible) * assiette;
  const crds = S.crds * assiette;
  return { brut: b, cotisations: cot, csgDeductible, csgNonDeductible, crds, netImposable: b - cot - csgDeductible };
}

export type Foyer = { situation: Situation; enfants: number; parentIsole: boolean; bruts: number[] };
export type EstimationFoyer = { salaires: DetailSalaire[]; abattements: number[]; ir: DetailIR; csgCrds: number };

export function estimerFoyer(f: Foyer): EstimationFoyer {
  const salaires = f.bruts.map(salaireVersImposable);
  const abattements = salaires.map((s) => abattement10(s.netImposable));
  const rni = salaires.reduce((a, s, i) => a + s.netImposable - abattements[i], 0);
  const ir = calculIR(rni, f.situation, f.enfants, f.parentIsole);
  const csgCrds = salaires.reduce((a, s) => a + s.csgDeductible + s.csgNonDeductible + s.crds, 0);
  return { salaires, abattements, ir, csgCrds };
}

/** Salaire net annuel (après cotisations, CSG et CRDS), selon les taux ci-dessus. */
export function netAnnuel(brutAnnuel: number): number {
  const s = salaireVersImposable(brutAnnuel);
  return s.brut - s.cotisations - s.csgDeductible - s.csgNonDeductible - s.crds;
}

/** Brut annuel qui donne un net annuel donné (recherche par dichotomie, à l'euro près). */
export function brutPourNetAnnuel(net: number): number {
  let lo = 0, hi = Math.max(1000, net * 2);
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (netAnnuel(m) < net) lo = m; else hi = m; }
  return Math.round(hi);
}
