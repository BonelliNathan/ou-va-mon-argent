// Moteur du simulateur complet : tout ce qu'un foyer paie à la puissance publique, directement ou dans les prix.
// Module pur (aucun accès au navigateur), testé par `node --test` (src/lib/fiscalite.test.ts).
// Calcul porté de data/fiscalite/tools/cas_tests.py ; paramètres : src/data/fiscalite-2026.json
// (généré depuis data/fiscalite/baremes-2026.json par data/fiscalite/tools/export_app.py). Méthode : data/fiscalite/spec-simulateur.md.
import F from '../data/fiscalite-2026.json' with { type: 'json' };
import { abattement10, calculIR, salaireVersImposable, type Situation } from './impot.ts';

export const PARAMS = F;

export type Statut = 'salarie' | 'fonctionnaire' | 'ae';
export type ActiviteAE = 'vente' | 'services_bic' | 'bnc' | 'bnc_cipav';
export type Taille = 'moins11' | '11a49' | '50plus';
export type Groupe = 'travail' | 'conso' | 'patrimoine' | 'employeur';

/** Entrée « résolue » : chaque valeur est connue (saisie ou moyenne déjà substituée). Montants annuels en euros. */
export type Entree = {
  statut: Statut;
  situation: Situation;
  enfants: number;
  parentIsole?: boolean;
  /** Salarié du privé : brut annuel de la personne 1 (si statut salarié) puis du conjoint (toujours traité comme salarié du privé). */
  bruts: number[];
  taille?: Taille;
  fonctionnaire?: { traitement: number; primes: number };
  ae?: { activite: ActiviteAE; ca: number; versementLiberatoire: boolean };
  logement: 'locataire' | 'proprietaire';
  taxeFonciere?: number;
  thResidenceSecondaire?: number;
  /** Dépenses déclarées (annuelles) ; absentes = part moyenne de la consommation (structure Insee 2025). */
  courses?: number;
  carburant?: number;
  tabacPaquetsSemaine?: number;
  capital?: { dividendes?: number; peaGains?: number; assuranceVieGains?: number; assuranceVieAnciennete?: 'plus8' | 'moins8'; assuranceVieGrosEncours?: boolean; loyersNus?: number };
  assurances?: { auto?: number; habitation?: number; sante?: number };
  /** Impôt sur le revenu lu sur l'avis : remplace l'estimation. */
  impotConnu?: number;
  /** Plafonne la consommation estimée au revenu disponible (pas d'épargne négative). Vrai par défaut. */
  plafonnerConso?: boolean;
};

export type Ligne = {
  id: string; groupe: Groupe; label: string; montant: number;
  /** Explication courte + source (info-bulle). */
  detail: string; source: string; sourceUrl: string;
  /** Clés de saisie dont dépend la ligne (pour marquer « estimé » si l'une a pris la valeur moyenne). */
  depend: string[];
  /** Estimation par construction (consommation répartie selon une moyenne nationale). */
  modele?: boolean;
};

export type Resultat = {
  lignes: Ligne[];
  totalToi: number;
  totalEmployeur: number;
  ir: number;
  revenuDisponible: number;
  consommation: number;
  tauxEpargne: number;
  consoPlafonnee: boolean;
  tvaParPoste: Record<string, number>;
};

const P = F.pass_annuel;
const SRC_URSSAF = 'https://www.urssaf.fr/accueil/outils-documentation/taux-baremes/taux-cotisations-secteur-prive.html';
const SRC_IR = 'https://www.impots.gouv.fr/www2/fichiers/documentation/brochure/ir_2026/pdf_som/21-calcul_impot_369a382.pdf';

/** Cotisations patronales d'un salarié du privé, après réduction générale dégressive unique (RGDU 2026). */
export function employeurPrive(brut: number, taille: Taille = '11a49') {
  const E = F.employeur, R = F.rgdu;
  const moins50 = taille !== '50plus';
  const ge11 = taille !== 'moins11';
  const t1 = Math.min(brut, P), t2 = Math.max(0, Math.min(brut, 8 * P) - P);
  const fnal = moins50 ? E.fnal_moins_50 : E.fnal_50_et_plus;
  const tdelta = moins50 ? R.tdelta_fnal_0_10 : R.tdelta_fnal_0_50;
  const imput = E.maladie_taux_applicable_cas_general * brut
    + E.vieillesse_deplafonnee * brut + E.vieillesse_plafonnee * t1
    + fnal * t1 + E.allocations_familiales_taux_applicable_cas_general * brut + E.csa * brut
    + E.agirc_arrco_t1_employeur * t1 + E.agirc_arrco_t2_employeur * t2 + E.ceg_employeur.t1 * t1 + E.ceg_employeur.t2 * t2
    + (brut > P ? E.cet_employeur * Math.min(brut, 8 * P) : 0)
    + E.chomage_patronal * Math.min(brut, 4 * P);
  const atmp = E.at_mp_moyen_national * brut;
  const atmpImput = Math.min(atmp, R.plafond_imputation_atmp * brut);
  const hors = atmp - atmpImput + E.ags * Math.min(brut, 4 * P) + E.dialogue_social * brut
    + (ge11 ? E.formation_taxe_apprentissage_11_et_plus : E.formation_taxe_apprentissage_moins_11) * brut;
  const smic = R.smic_annuel_reference;
  let coef = 0;
  if (brut > 0 && brut < 3 * smic) {
    coef = R.tmin + tdelta * Math.pow(0.5 * (3 * smic / brut - 1), R.p);
    coef = Math.min(Math.round(coef * 1e4) / 1e4, R.tmin + tdelta);
  }
  const rgdu = Math.min(coef * brut, imput + atmpImput);
  const brutPatronal = imput + atmp + hors;
  return { brutPatronal, rgdu, net: brutPatronal - rgdu, coef };
}

/** Taux d'épargne selon le revenu disponible par unité de consommation (interpolation entre quintiles, Insee 2022). */
export function tauxEpargne(rdParUc: number): number {
  const xs = F.epargne.rd_par_uc, ys = F.epargne.quintiles;
  if (rdParUc <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) {
    if (rdParUc <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (rdParUc - xs[i - 1]) / (xs[i] - xs[i - 1]);
  }
  return ys[ys.length - 1];
}

export const unitesConso = (adultes: number, enfants: number) => 1 + 0.5 * (adultes - 1) + 0.3 * enfants;

type Postes = keyof typeof F.tva_postes;

/** Consommation estimée, TVA par poste et accises (électricité, gaz, carburant, tabac). */
export function consoTaxes(rd: number, nUc: number, logement: 'locataire' | 'proprietaire',
  fixes: { courses?: number; carburant?: number; tabac?: number }, plafonner: boolean) {
  const e = tauxEpargne(rd / nUc);
  let C = rd * (1 - e);
  const plafonnee = plafonner && C > rd;
  if (plafonnee) C = Math.max(0, rd);
  const montants: Record<string, number> = {};
  for (const [g, p] of Object.entries(F.tva_postes)) montants[g] = p.montant_md;
  montants.logement_loyers = logement === 'locataire' ? F.loyers_payes_md : F.loyers_imputes_md;
  const tot = Object.values(montants).reduce((a, x) => a + x, 0);
  const parts: Record<string, number> = {};
  for (const g in montants) parts[g] = montants[g] / tot;
  const fx: Record<string, number> = {};
  if (fixes.courses != null) fx.alimentation = fixes.courses;
  if (fixes.carburant != null) fx.carburants = fixes.carburant;
  if (fixes.tabac != null) fx.tabac = fixes.tabac;
  const restePart = 1 - Object.keys(fx).reduce((a, g) => a + parts[g], 0);
  // Les dépenses déclarées s'imposent ; le reste de la consommation (jamais négatif) est réparti au prorata.
  const reste = Math.max(0, C - Object.values(fx).reduce((a, x) => a + x, 0));
  const dep: Record<string, number> = {};
  for (const g in parts) dep[g] = g in fx ? fx[g] : reste * parts[g] / restePart;
  const tva: Record<string, number> = {};
  for (const g in dep) tva[g] = dep[g] * F.tva_postes[g as Postes].taux;
  const En = F.energie_logement_m, A = F.accises_logement;
  const accElec = En.electricite / A.prix_ttc_eur_mwh.electricite * A.electricite_eur_mwh;
  const accGaz = En.gaz / A.prix_ttc_eur_mwh.gaz * A.gaz_eur_mwh;
  const acciseEnergie = dep.energie_logement * (accElec + accGaz) / En.total;
  const acciseCarburant = dep.carburants / F.carburant.prix_gazole_2025_eur_l * F.carburant.accise_gazole_eur_l;
  let acciseTabac = 0;
  if (fixes.tabac != null && fixes.tabac > 0) {
    const T = F.tabac, prix = T.prix_moyen_pondere_paquet_20_fev_2026;
    const parPaquet = Math.max(T.cigarettes_taux_accise * prix + T.cigarettes_tarif_eur_1000 / 50, T.cigarettes_minimum_perception_eur_1000 / 50);
    acciseTabac = fixes.tabac / prix * parPaquet;
  }
  const tvaTotale = Object.values(tva).reduce((a, x) => a + x, 0);
  const imputes = logement === 'proprietaire' ? dep.logement_loyers : 0;
  return { tauxEpargne: e, consommation: C, consommationPayee: C - imputes, plafonnee, dep, tva, tvaTotale, acciseEnergie, acciseCarburant, acciseTabac };
}

const r0 = (x: number) => Math.round(x);

/** Calcule toutes les lignes du ticket. */
/**
 * Impôt sur les gains d'une assurance-vie rachetée dans l'année (primes versées depuis le 27/09/2017, PFU).
 * Moins de 8 ans : 12,8 % de tous les gains. 8 ans et plus : abattement de 4 600 € (9 200 € en couple), puis 7,5 %
 * (12,8 % si l'encours de primes dépasse 150 000 € : surestimation assumée, la loi coupe les gains en deux fractions).
 * Les prélèvements sociaux (17,2 %) sont comptés à part.
 */
export function impotAssuranceVie(gains: number, anciennete: 'plus8' | 'moins8', couple: boolean, grosEncours: boolean): number {
  const A = F.assurance_vie;
  if (!(gains > 0)) return 0;
  if (anciennete === 'moins8') return gains * A.pfu_moins_8_ans;
  const base = Math.max(0, gains - (couple ? A.abattement_couple : A.abattement_seul));
  return base * (grosEncours ? A.taux_au_dela_150k : A.taux_plus_8_ans);
}

export function calculer(x: Entree): Resultat {
  const L: Ligne[] = [];
  const add = (l: Ligne) => { L.push(l); };
  const couple = x.situation === 'couple';
  const adultes = couple ? 2 : 1;
  const taille = x.taille ?? '11a49';
  // ---- Travail : revenus de chaque adulte ----
  let cotSal = 0, csg = 0, net = 0, rniTravail = 0, employeur = 0, cotPension = 0, cotAE = 0, vl = 0, empFonction = 0;
  const brutsPrives: number[] = [];
  if (x.statut === 'salarie' && x.bruts[0] != null) brutsPrives.push(x.bruts[0]);
  if (couple && x.bruts[1] != null) brutsPrives.push(x.bruts[1]);
  for (const b of brutsPrives) {
    const s = salaireVersImposable(b);
    cotSal += s.cotisations;
    csg += s.csgDeductible + s.csgNonDeductible + s.crds;
    net += s.brut - s.cotisations - s.csgDeductible - s.csgNonDeductible - s.crds;
    rniTravail += s.netImposable - abattement10(s.netImposable);
    employeur += employeurPrive(b, taille).net;
  }
  if (x.statut === 'fonctionnaire' && x.fonctionnaire) {
    const { traitement: t, primes: pr } = x.fonctionnaire, Fo = F.fonctionnaire, S = F.csg;
    const pension = Fo.pension_civile_salarie * t;
    const rafp = Fo.rafp_salarie * Math.min(pr, 0.2 * t);
    const brut = t + pr;
    const assiette = S.assiette * Math.min(brut, 4 * P) + Math.max(0, brut - 4 * P);
    const c = (S.csg_deductible + S.csg_non_deductible + S.crds) * assiette;
    cotPension = pension + rafp; csg += c;
    net += brut - pension - rafp - c;
    const imposable = brut - pension - rafp - S.csg_deductible * assiette;
    rniTravail += imposable - abattement10(imposable);
    empFonction = Fo.contribution_employeur_pensions_etat_2026 * t;
  }
  if (x.statut === 'ae' && x.ae) {
    const M = F.micro, a = x.ae;
    const cleCot = a.activite === 'bnc' ? 'bnc_non_reglemente' : a.activite;
    const taux = M.cotisations[cleCot];
    cotAE = a.ca * taux;
    const famille = a.activite === 'vente' ? 'vente' : a.activite === 'services_bic' ? 'services_bic' : 'bnc';
    if (a.versementLiberatoire) vl = a.ca * M.versement_liberatoire[famille];
    else {
      const ab = Math.min(a.ca, Math.max(M.abattement.minimum, a.ca * M.abattement[famille]));
      rniTravail += a.ca - ab;
    }
    net += a.ca - cotAE;
  }
  // ---- Patrimoine : loyers (micro-foncier), placements ----
  const cap = x.capital ?? {};
  const loyers = cap.loyersNus ?? 0;
  const foncierImposable = loyers * (1 - F.foncier.micro_abattement);
  const psFoncier = foncierImposable * F.foncier.ps;
  const irSans = calculIR(rniTravail, x.situation, x.enfants, x.parentIsole).impot;
  const irAvec = loyers > 0 ? calculIR(rniTravail + foncierImposable, x.situation, x.enfants, x.parentIsole).impot : irSans;
  const irTravail = x.impotConnu != null ? x.impotConnu : irSans;
  const irFoncier = x.impotConnu != null ? 0 : irAvec - irSans;
  const div = cap.dividendes ?? 0, pea = cap.peaGains ?? 0, av = cap.assuranceVieGains ?? 0;
  const pfu = div * (F.capital.pfu_ir + F.capital.ps_general);
  const psPea = pea * F.capital.ps_general;
  const psAv = av * F.assurance_vie.ps; // 17,2 % : la hausse LFSS 2026 (18,6 %) exclut l'assurance-vie
  const irAv = impotAssuranceVie(av, cap.assuranceVieAnciennete ?? 'plus8', x.situation === 'couple', !!cap.assuranceVieGrosEncours);
  const irTotal = irTravail + irFoncier;

  // ---- Consommation ----
  const rd = net - irTotal - vl + loyers - psFoncier;
  const nUc = unitesConso(adultes, x.enfants);
  const tabacAn = x.tabacPaquetsSemaine != null ? x.tabacPaquetsSemaine * 52 * F.tabac.prix_moyen_pondere_paquet_20_fev_2026 : undefined;
  const c = consoTaxes(Math.max(0, rd), nUc, x.logement, { courses: x.courses, carburant: x.carburant, tabac: tabacAn }, x.plafonnerConso !== false);

  const depTravail = ['revenu', 'statut', 'foyer'];
  if (cotSal) add({ id: 'cot_sal', groupe: 'travail', label: 'Cotisations salariales', montant: cotSal, depend: depTravail,
    detail: 'Retraite de base et complémentaire, retenues sur ton salaire brut (taux 2026).', source: 'Urssaf, taux 2026', sourceUrl: SRC_URSSAF });
  if (cotPension) add({ id: 'cot_pension', groupe: 'travail', label: 'Retraite des fonctionnaires', montant: cotPension, depend: depTravail,
    detail: 'Pension civile 11,10 % du traitement et RAFP 5 % des primes (plafond 20 % du traitement).', source: 'service-public.fr', sourceUrl: F.fonctionnaire.source_url_salarie });
  if (cotAE) add({ id: 'cot_ae', groupe: 'travail', label: 'Cotisations micro-entrepreneur', montant: cotAE, depend: depTravail,
    detail: `Pourcentage du chiffre d’affaires selon l’activité (${(cotAE / x.ae!.ca * 100).toLocaleString('fr-FR')} %), CSG et CRDS comprises.`, source: 'service-public.fr, taux 2026', sourceUrl: F.micro.source_url });
  if (csg) add({ id: 'csg', groupe: 'travail', label: 'CSG et CRDS', montant: csg, depend: depTravail,
    detail: '9,7 % de 98,25 % du brut. Finance surtout la Sécurité sociale et le remboursement de la dette sociale.', source: 'Urssaf', sourceUrl: SRC_URSSAF });
  if (vl) add({ id: 'vl', groupe: 'travail', label: 'Impôt sur le revenu (versement libératoire)', montant: vl, depend: depTravail,
    detail: 'Pourcentage du chiffre d’affaires payé avec les cotisations, à la place du barème.', source: 'impots.gouv.fr', sourceUrl: 'https://www.impots.gouv.fr/professionnel/le-versement-liberatoire' });
  add({ id: 'ir', groupe: 'travail', label: 'Impôt sur le revenu', montant: irTravail, depend: x.impotConnu != null ? [] : depTravail,
    detail: x.impotConnu != null ? 'Montant de ton avis d’impôt.' : 'Barème 2026 sur les revenus 2025, avec quotient familial et décote. Hors réductions et crédits d’impôt.', source: 'impots.gouv.fr, brochure IR 2026', sourceUrl: SRC_IR });

  const tvaPoste = (g: string) => c.tva[g] ?? 0;
  add({ id: 'tva', groupe: 'conso', label: 'TVA', montant: c.tvaTotale, depend: ['revenu', 'foyer', 'courses', 'logement', 'voiture', 'tabac'], modele: true,
    detail: `Incluse dans le prix de presque tout ce que tu achètes : courses ${r0(tvaPoste('alimentation'))} €, autres achats ${r0(tvaPoste('autres_biens_services'))} €, resto et vacances ${r0(tvaPoste('resto_hebergement'))} €, énergie ${r0(tvaPoste('energie_logement'))} €, carburant ${r0(tvaPoste('carburants'))} €. Les loyers, la santé remboursée et les assurances n’en paient pas.`,
    source: 'Insee, consommation des ménages 2025 ; taux de TVA', sourceUrl: F.conso_source_url });
  add({ id: 'acc_carb', groupe: 'conso', label: 'Taxe sur le carburant', montant: c.acciseCarburant, depend: ['voiture', 'revenu'], modele: x.carburant == null,
    detail: 'Accise sur les produits énergétiques (ex-TICPE) : environ 0,61 € par litre de gazole, en plus de la TVA.', source: 'service-public.fr, tarifs 2026', sourceUrl: F.carburant.source_url });
  add({ id: 'acc_energie', groupe: 'conso', label: 'Taxe sur l’électricité et le gaz', montant: c.acciseEnergie, depend: ['revenu', 'foyer'], modele: true,
    detail: 'Accise sur l’électricité (30,62 €/MWh) et le gaz (16,66 €/MWh), comprise dans la facture.', source: 'Légifrance, tarifs août 2026', sourceUrl: F.accises_logement.source_url });
  add({ id: 'acc_tabac', groupe: 'conso', label: 'Taxe sur le tabac', montant: c.acciseTabac, depend: ['tabac'],
    detail: 'Accise : environ 8,30 € sur un paquet à 12,43 € (prix moyen), en plus de la TVA.', source: 'Douane, circulaire tabacs 2026', sourceUrl: F.tabac.source_url });
  const as = x.assurances ?? {};
  const tsca = (as.auto ?? 0) * F.tsca.auto / (1 + F.tsca.auto) + (as.habitation ?? 0) * F.tsca.habitation / (1 + F.tsca.habitation)
    + (as.sante ?? 0) * F.tsca.sante / (1 + F.tsca.sante);
  add({ id: 'tsca', groupe: 'conso', label: 'Taxe sur les assurances', montant: tsca, depend: ['assurances'],
    detail: 'Taxe spéciale sur les conventions d’assurance (pas de TVA sur les assurances) : auto au taux moyen entre garanties ; habitation au taux plancher de 9 %, donc au moins ce montant. Complémentaire santé : taxe de solidarité additionnelle de 13,27 %. Contrat non renseigné : 0 €.', source: 'CGI art. 1001 ; CSS art. L. 862-4', sourceUrl: F.tsca.source_url });

  const tf = x.taxeFonciere ?? (x.logement === 'proprietaire' ? F.taxe_fonciere_moyenne : 0);
  add({ id: 'tf', groupe: 'patrimoine', label: 'Taxe foncière', montant: tf, depend: ['logement', 'taxeFonciere'],
    detail: 'Payée chaque année par les propriétaires, pour la commune et l’intercommunalité. Moyenne 2025 : 1 117 €.', source: 'DGFiP Statistiques n° 46', sourceUrl: F.taxe_fonciere_source_url });
  add({ id: 'th', groupe: 'patrimoine', label: 'Taxe d’habitation (résidence secondaire)', montant: x.thResidenceSecondaire ?? 0, depend: ['residence', 'th'],
    detail: 'Supprimée pour la résidence principale, elle reste due sur une résidence secondaire. Moyenne 2025 : 1 094 €.', source: 'DGFiP Statistiques n° 52', sourceUrl: F.th_source_url });
  add({ id: 'foncier', groupe: 'patrimoine', label: 'Impôt et prélèvements sur tes loyers', montant: irFoncier + psFoncier, depend: ['placements'],
    detail: 'Micro-foncier : 30 % d’abattement, impôt au barème et prélèvements sociaux de 17,2 %.', source: 'service-public.fr', sourceUrl: F.foncier.source_url });
  add({ id: 'placements', groupe: 'patrimoine', label: 'Prélèvements sur tes placements', montant: pfu + psPea + psAv + irAv, depend: ['placements'],
    detail: 'Dividendes et intérêts : flat tax 31,4 %. PEA de plus de 5 ans : 18,6 % de prélèvements sociaux. Assurance-vie : prélèvements sociaux de 17,2 % (la hausse 2026 ne la concerne pas) et impôt forfaitaire sur les gains retirés (7,5 % ou 12,8 % après abattement).', source: 'service-public.fr', sourceUrl: F.capital.source_url });

  if (employeur) add({ id: 'employeur', groupe: 'employeur', label: 'Cotisations patronales', montant: employeur, depend: ['revenu', 'statut', 'taille'],
    detail: 'Versées par l’employeur en plus de ton brut (maladie, retraite, famille, chômage…), après la réduction générale sur les bas salaires.', source: 'Urssaf, taux 2026 et RGDU', sourceUrl: SRC_URSSAF });
  if (empFonction) add({ id: 'employeur_fp', groupe: 'employeur', label: 'Contribution de l’État à ta retraite', montant: empFonction, depend: ['revenu', 'statut'],
    detail: '82,28 % du traitement, versés par l’État employeur pour financer les pensions. Les autres cotisations employeur ne sont pas comptées.', source: 'décret n° 2025-1341', sourceUrl: F.fonctionnaire.source_url_employeur });

  const totalToi = L.filter((l) => l.groupe !== 'employeur').reduce((a, l) => a + l.montant, 0);
  const totalEmployeur = L.filter((l) => l.groupe === 'employeur').reduce((a, l) => a + l.montant, 0);
  return { lignes: L, totalToi, totalEmployeur, ir: irTotal + vl, revenuDisponible: rd, consommation: c.consommationPayee, tauxEpargne: c.tauxEpargne, consoPlafonnee: c.plafonnee, tvaParPoste: c.tva };
}
