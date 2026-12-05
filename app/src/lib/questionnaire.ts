// État du questionnaire du simulateur complet : réponses, valeurs par défaut sourcées, sérialisation dans l'adresse.
// Module pur, testé par src/lib/questionnaire.test.ts. Moteur de calcul : ./fiscalite.ts.
import { calculer, PARAMS, type ActiviteAE, type Entree, type Resultat, type Statut, type Taille } from './fiscalite.ts';
import { brutPourNetAnnuel, netAnnuel, type Situation } from './impot.ts';

/** 'nsp' = « Je ne sais pas » (valeur moyenne sourcée) ; undefined = question pas encore vue. */
export type R<T> = T | 'nsp';
export type ModeSim = 'simple' | 'detaille';

export type Reponses = {
  statut?: R<Statut>;
  situation?: R<Situation>;
  enfants?: number;
  /** Revenu mensuel de la personne (brut ou net selon revenuNet) ; AE : chiffre d'affaires annuel dans aeCa. */
  revenu?: R<number>;
  revenuNet?: boolean;
  revenu2?: R<number>;
  taille?: R<Taille>;
  primes?: R<number>;
  aeActivite?: ActiviteAE;
  aeCa?: R<number>;
  aeVl?: boolean;
  courses?: R<number>;
  logement?: R<'locataire' | 'proprietaire'>;
  taxeFonciere?: R<number>;
  residence?: R<'oui' | 'non'>;
  th?: R<number>;
  voiture?: R<'oui' | 'non'>;
  carburant?: R<number>;
  tabac?: R<number>;
  placements?: 'vu' | 'nsp';
  dividendes?: number;
  pea?: number;
  assuranceVie?: number;
  avAnciennete?: 'plus8' | 'moins8';
  avGros?: boolean;
  loyers?: number;
  assurances?: 'vu' | 'nsp';
  assAuto?: number;
  assHab?: number;
  assSante?: number;
  impot?: number;
  aides?: number;
};

export type QuestionId = 'statut' | 'foyer' | 'revenu' | 'courses' | 'logement' | 'residence' | 'voiture' | 'tabac' | 'placements' | 'assurances' | 'impot';

export function questions(mode: ModeSim): QuestionId[] {
  return mode === 'simple'
    ? ['foyer', 'revenu', 'courses', 'logement', 'voiture', 'tabac']
    : ['statut', 'revenu', 'foyer', 'courses', 'logement', 'residence', 'voiture', 'tabac', 'placements', 'assurances', 'impot'];
}

/** Une question est « vue » quand sa réponse principale est connue ou passée. */
export function estVue(q: QuestionId, r: Reponses): boolean {
  switch (q) {
    case 'statut': return r.statut !== undefined;
    case 'foyer': return r.situation !== undefined;
    case 'revenu': return statutDe(r) === 'ae' ? r.aeCa !== undefined : r.revenu !== undefined;
    case 'courses': return r.courses !== undefined;
    case 'logement': return r.logement !== undefined;
    case 'residence': return r.residence !== undefined;
    case 'voiture': return r.voiture !== undefined;
    case 'tabac': return r.tabac !== undefined;
    case 'placements': return r.placements !== undefined;
    case 'assurances': return r.assurances !== undefined;
    case 'impot': return r.impot !== undefined || r.aides !== undefined;
  }
}

export const statutDe = (r: Reponses): Statut => (r.statut === undefined || r.statut === 'nsp' ? 'salarie' : r.statut);
const num = (v: R<number> | undefined): number | undefined => (typeof v === 'number' ? v : undefined);

/** Salaire net médian du privé (Insee 2024) : valeur retenue quand le revenu n'est pas donné. */
export const NET_MEDIAN_MENSUEL = PARAMS.salaire_net_median_mensuel;
const brutMedianAnnuel = () => brutPourNetAnnuel(NET_MEDIAN_MENSUEL * 12);
const brutAnnuel = (mensuel: number, net: boolean) => (net ? brutPourNetAnnuel(mensuel * 12) : mensuel * 12);

export type Resolution = {
  entree: Entree;
  /** Clés de dépendance dont la valeur est une moyenne (réponse « Je ne sais pas » ou question pas encore vue). */
  estimes: Set<string>;
  /** Clés de dépendance déjà vues (ou sans objet dans ce mode). */
  vues: Set<string>;
};

/** Transforme les réponses en entrée du moteur, en remplaçant chaque inconnue par sa valeur par défaut sourcée. */
export function resoudre(r: Reponses, mode: ModeSim): Resolution {
  const estimes = new Set<string>();
  const vues = new Set<string>(['statut', 'taille', 'residence', 'th', 'placements', 'assurances', 'taxeFonciere']);
  const qs = questions(mode);
  const vue = (q: QuestionId) => !qs.includes(q) || estVue(q, r);
  const marquer = (cle: string, q: QuestionId, defaut: boolean) => {
    if (vue(q)) vues.add(cle); else vues.delete(cle);
    if (defaut) estimes.add(cle);
  };
  const statut = mode === 'simple' ? 'salarie' : statutDe(r);
  marquer('statut', 'statut', mode === 'detaille' && r.statut !== undefined && r.statut === 'nsp');
  const situation: Situation = r.situation === 'couple' ? 'couple' : 'seul';
  const enfants = r.situation === undefined || r.situation === 'nsp' ? 0 : r.enfants ?? 0;
  marquer('foyer', 'foyer', r.situation === undefined || r.situation === 'nsp');

  const net = !!r.revenuNet;
  const bruts: number[] = [];
  let revenuDefaut = false;
  const e: Entree = { statut, situation, enfants, bruts, logement: 'proprietaire' };
  const rev = num(r.revenu);
  if (statut === 'salarie') bruts.push(rev != null ? brutAnnuel(rev, net) : brutMedianAnnuel());
  if (statut === 'fonctionnaire') {
    // Traitement indiciaire brut mensuel ; à défaut, le brut médian du privé (pas de moyenne de la fonction publique dans nos sources).
    const t = rev != null ? brutAnnuel(rev, net) : brutMedianAnnuel();
    e.fonctionnaire = { traitement: t, primes: (num(r.primes) ?? 0) * 12 };
    if (mode === 'detaille' && r.primes === 'nsp') revenuDefaut = true;
  }
  if (statut === 'ae') {
    const activite = r.aeActivite ?? 'services_bic';
    let ca = num(r.aeCa);
    if (ca == null) {
      // Convention : chiffre d'affaires qui laisse le revenu net médian du privé après cotisations.
      const cle = activite === 'bnc' ? 'bnc_non_reglemente' : activite;
      ca = (NET_MEDIAN_MENSUEL * 12) / (1 - PARAMS.micro.cotisations[cle]);
      revenuDefaut = true;
    }
    e.ae = { activite, ca, versementLiberatoire: !!r.aeVl };
  } else if (rev == null) revenuDefaut = true;
  if (situation === 'couple') {
    const r2 = num(r.revenu2);
    bruts[statut === 'salarie' ? 1 : 0] = r2 != null ? brutAnnuel(r2, net) : brutMedianAnnuel();
    if (r2 == null) revenuDefaut = true;
    if (statut !== 'salarie') { bruts.unshift(NaN); } // personne 1 non salariée : le conjoint est en position 2
  }
  marquer('revenu', 'revenu', revenuDefaut);
  if (mode === 'detaille') {
    if (r.taille !== undefined && r.taille !== 'nsp') e.taille = r.taille; else estimes.add('taille');
  } else estimes.add('taille');

  const courses = num(r.courses);
  if (courses != null) e.courses = courses * 12;
  marquer('courses', 'courses', courses == null);

  const logement = r.logement === 'locataire' ? 'locataire' : 'proprietaire'; // à défaut : propriétaire (57,3 % des ménages, Insee 2026)
  e.logement = logement;
  marquer('logement', 'logement', r.logement === undefined || r.logement === 'nsp');
  if (logement === 'proprietaire') {
    const tf = num(r.taxeFonciere);
    if (tf != null) e.taxeFonciere = tf; else estimes.add('taxeFonciere');
  }
  if (r.residence === 'oui') {
    const th = num(r.th);
    e.thResidenceSecondaire = th ?? PARAMS.th_residence_secondaire_moyenne;
    if (th == null) estimes.add('th');
  }
  if (r.voiture === 'non') e.carburant = 0;
  else if (r.voiture === 'oui') {
    const c = num(r.carburant);
    e.carburant = c != null ? c * 12 : PARAMS.carburant.moyenne_par_menage_eur_an;
    if (c == null) estimes.add('voiture');
  }
  marquer('voiture', 'voiture', r.voiture === undefined || r.voiture === 'nsp');
  const tabac = num(r.tabac);
  if (tabac != null) e.tabacPaquetsSemaine = tabac;
  marquer('tabac', 'tabac', tabac == null);
  if (r.placements === 'vu') e.capital = { dividendes: r.dividendes, peaGains: r.pea, assuranceVieGains: r.assuranceVie, assuranceVieAnciennete: r.avAnciennete, assuranceVieGrosEncours: r.avGros, loyersNus: r.loyers };
  marquer('placements', 'placements', false);
  if (r.assurances === 'vu') e.assurances = { auto: r.assAuto, habitation: r.assHab, sante: r.assSante };
  marquer('assurances', 'assurances', false);
  if (mode === 'detaille' && r.impot != null) e.impotConnu = r.impot;
  if (mode === 'simple' && r.impot != null && !estVue('revenu', r)) e.impotConnu = r.impot; // ancien lien « ?impot= »
  return { entree: e, estimes, vues };
}

export function simuler(r: Reponses, mode: ModeSim): { res: Resultat; resolution: Resolution } {
  const resolution = resoudre(r, mode);
  const e = resolution.entree;
  return { res: calculer(e), resolution };
}

/* ---------- Adresse : état ↔ paramètres d'URL (pour le lien partagé) ----------
   Une clé courte par réponse ; « ~ » = « Je ne sais pas ». Compatible avec l'ancien lien « ?impot=2340 ». */
const CLES: [keyof Reponses, string, 'n' | 's' | 'b'][] = [
  ['statut', 'st', 's'], ['situation', 'sit', 's'], ['enfants', 'enf', 'n'], ['revenu', 'rev', 'n'], ['revenuNet', 'net', 'b'],
  ['revenu2', 'rev2', 'n'], ['taille', 'tai', 's'], ['primes', 'pri', 'n'], ['aeActivite', 'act', 's'], ['aeCa', 'ca', 'n'], ['aeVl', 'vl', 'b'],
  ['courses', 'cou', 'n'], ['logement', 'log', 's'], ['taxeFonciere', 'tf', 'n'], ['residence', 'rs', 's'], ['th', 'th', 'n'],
  ['voiture', 'voi', 's'], ['carburant', 'car', 'n'], ['tabac', 'tab', 'n'], ['placements', 'pla', 's'], ['dividendes', 'div', 'n'],
  ['pea', 'pea', 'n'], ['assuranceVie', 'av', 'n'], ['avAnciennete', 'ava', 's'], ['avGros', 'avg', 'b'], ['loyers', 'loy', 'n'], ['assurances', 'ass', 's'], ['assAuto', 'aau', 'n'],
  ['assHab', 'aha', 'n'], ['assSante', 'asa', 'n'], ['impot', 'impot', 'n'], ['aides', 'aid', 'n'],
];
const VALEURS: Partial<Record<keyof Reponses, string[]>> = {
  statut: ['salarie', 'fonctionnaire', 'ae'], situation: ['seul', 'couple'], taille: ['moins11', '11a49', '50plus'],
  aeActivite: ['vente', 'services_bic', 'bnc', 'bnc_cipav'], logement: ['locataire', 'proprietaire'], residence: ['oui', 'non'],
  voiture: ['oui', 'non'], placements: ['vu'], assurances: ['vu'], avAnciennete: ['plus8', 'moins8'],
};

export function versParams(r: Reponses): string {
  const p = new URLSearchParams();
  for (const [k, c, t] of CLES) {
    const v = r[k];
    if (v === undefined) continue;
    if (v === 'nsp') p.set(c, '~');
    else if (t === 'b') { if (v) p.set(c, '1'); }
    else p.set(c, String(t === 'n' ? Math.round(Number(v) * 100) / 100 : v));
  }
  return p.toString();
}

export function depuisParams(search: string): Reponses | null {
  const p = new URLSearchParams(search);
  const r: Record<string, unknown> = {};
  let n = 0;
  for (const [k, c, t] of CLES) {
    const v = p.get(c);
    if (v == null) continue;
    if (v === '~' && t !== 'b') { r[k] = 'nsp'; n++; continue; }
    if (t === 'b') { r[k] = v === '1'; n++; continue; }
    if (t === 'n') {
      const x = Number(v.replace(',', '.'));
      if (Number.isFinite(x) && x >= 0 && x <= 10_000_000) { r[k] = x; n++; }
      continue;
    }
    if (VALEURS[k]?.includes(v)) { r[k] = v; n++; }
  }
  return n ? (r as Reponses) : null;
}

/** Revenu net annuel du foyer avant impôt (pour les phrases du résultat). */
export const netDuBrut = netAnnuel;
