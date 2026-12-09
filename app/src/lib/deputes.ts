// Page /deputes/ : types, géométrie de l'hémicycle, agrégats. Données : src/data/deputes.json (data/deputes/build_deputes.py).
export type Compte = [total: number, pris: number, enPersonne: number];
export type MandatLocal = { s: string; l: string; f: string; deb: string; inc: boolean; tr?: boolean };
/** Montant publié pour une année : [année, montant en €, 1 si la déclaration montre une année partielle]. */
export type MontantAnnuel = [annee: number, montant: number, partielle: 0 | 1];
export type LigneHatvp = { k: string; t: string; ys?: MontantAnnuel[]; bn?: string };
/** Lignes HATVP par identifiant de député (public/deputes-declarations.json). */
export type Declarations = Record<string, LigneHatvp[]>;
export type SiegeVacant = { civ: string; prenom: string; nom: string; d: string; dn: string | null; c: number; fin: string; cause: string | null };
export type Deport = { d: string; c: string; t: string };
export type Mission = { o: string; q: string; d: string; k: string };
export type Depute = {
  id: string; civ: string; prenom: string; nom: string; g: string; s: number | null;
  d: string; dn: string | null; c: number; z: 'metropole' | 'outre_mer' | 'pacifique' | 'hfe_europe' | 'hfe_hors_europe';
  debut: string; roles: string[]; rx: string[]; spe: number;
  ns: string | null; ag: number | null; pf: string | null; al: [number | null, string | null];
  sol: Compte; ord: Compte;
  com: string | null; cm: [presents: number, excuses: number, absents: number] | null;
  hatvp: string | null;
  lo: MandatLocal[]; inc: boolean; qs: [number, number, number];
  dx: Deport[]; ms: Mission[]; jr: number; cv: number | null;
};
export type Groupe = { code: string; nom: string; couleur: string; n: number };

/** Ordre usuel des groupes de la gauche vers la droite de l'hémicycle (convention de lecture, pas le plan officiel des places). */
export const ORDRE_GROUPES = ['LFI-NFP', 'GDR', 'ECOS', 'SOC', 'LIOT', 'DEM', 'EPR', 'HOR', 'DR', 'UDR', 'RN', 'NI'];

export type Siege = { i: number; x: number; y: number; r: number; rang: number; angle: number };

/** 577 sièges en demi-cercle (rangées concentriques), triés de la gauche vers la droite. Boîte de dessin : 640 × 340. */
export function siegesHemicycle(total = 577, rangs = 10, centre = { x: 320, y: 322 }, rMin = 118, rMax = 304): { sieges: Siege[]; rayon: number } {
  const rayons = Array.from({ length: rangs }, (_, k) => rMin + (k * (rMax - rMin)) / (rangs - 1));
  const somme = rayons.reduce((a, b) => a + b, 0);
  const n = rayons.map((r) => Math.floor((total * r) / somme));
  let reste = total - n.reduce((a, b) => a + b, 0);
  for (let k = rangs - 1; reste > 0; k = (k - 1 + rangs) % rangs, reste--) n[k]++;
  const bruts: Omit<Siege, 'i'>[] = [];
  rayons.forEach((R, k) => {
    for (let j = 0; j < n[k]; j++) {
      const a = Math.PI * (1 - (n[k] === 1 ? 0.5 : j / (n[k] - 1)));
      bruts.push({ x: centre.x + R * Math.cos(a), y: centre.y - R * Math.sin(a), r: 0, rang: k, angle: a });
    }
  });
  bruts.sort((p, q) => q.angle - p.angle || p.rang - q.rang);
  const espRangs = (rMax - rMin) / (rangs - 1);
  const espArc = Math.min(...rayons.map((R, k) => (Math.PI * R) / Math.max(1, n[k] - 1)));
  const rayon = Math.round(Math.min(espRangs, espArc) * 0.42 * 10) / 10;
  return { sieges: bruts.map((s, i) => ({ ...s, i, r: rayon })), rayon };
}

/**
 * Nombre de rangées qui donne un hémicycle régulier : l'écart entre deux rangées
 * est le plus proche de l'écart entre deux sièges voisins sur la rangée la plus serrée.
 */
export function rangsEquilibres(total: number, rMin = 118, rMax = 304, maxRangs = 12): number {
  let meilleur = 2;
  let ecartMin = Infinity;
  for (let rangs = 2; rangs <= maxRangs; rangs++) {
    const { espRangs, espArc } = espacements(total, rangs, rMin, rMax);
    const ecart = Math.abs(Math.log(espRangs / espArc));
    if (ecart < ecartMin) { ecartMin = ecart; meilleur = rangs; }
  }
  return meilleur;
}

function espacements(total: number, rangs: number, rMin: number, rMax: number): { espRangs: number; espArc: number } {
  const { sieges } = siegesHemicycle(total, rangs, undefined, rMin, rMax);
  const parRang = Array.from({ length: rangs }, (_, k) => sieges.filter((s) => s.rang === k).length);
  const rayons = Array.from({ length: rangs }, (_, k) => rMin + (k * (rMax - rMin)) / (rangs - 1));
  return {
    espRangs: (rMax - rMin) / (rangs - 1),
    espArc: Math.min(...rayons.map((R, k) => (Math.PI * R) / Math.max(1, parRang[k] - 1))),
  };
}

/** Répartit les sièges (triés gauche → droite) entre les groupes dans l'ordre usuel ; les sièges sans titulaire sont à la fin. */
export function placer(deputes: Depute[], groupes: Groupe[], total = 577): (Depute | null)[] {
  const ordre = [...groupes].sort((a, b) => ORDRE_GROUPES.indexOf(a.code) - ORDRE_GROUPES.indexOf(b.code));
  const out: (Depute | null)[] = [];
  for (const g of ordre) {
    const membres = deputes.filter((d) => d.g === g.code).sort((a, b) => (a.s ?? 9999) - (b.s ?? 9999));
    out.push(...membres);
  }
  while (out.length < total) out.push(null);
  return out;
}

/** Part en %, arrondie à l'entier ; null s'il n'y a rien à compter. */
export function pct(pris: number, total: number): number | null {
  return total > 0 ? Math.round((100 * pris) / total) : null;
}

export type Agregat = { sol: number | null; ord: number | null; com: number | null; n: number };
/** Participation d'un ensemble de députés : les compteurs sont additionnés (pas de moyenne de pourcentages). */
export function agreger(ds: Depute[]): Agregat {
  let st = 0, sp = 0, ot = 0, op = 0, cp = 0, ct = 0;
  for (const d of ds) {
    st += d.sol[0]; sp += d.sol[1]; ot += d.ord[0]; op += d.ord[1];
    if (d.cm) { cp += d.cm[0]; ct += d.cm[0] + d.cm[1] + d.cm[2]; }
  }
  return { sol: pct(sp, st), ord: pct(op, ot), com: pct(cp, ct), n: ds.length };
}

export const nomComplet = (d: Depute) => `${d.prenom} ${d.nom}`;
const HORS_DE_FRANCE = 'Français établis hors de France';
const rangCirco = (c: number) => `${c}${c === 1 ? 're' : 'e'} circonscription`;
/** « Ariège (09), 2e circonscription » ; « Français établis hors de France, 3e circonscription ». */
export function libLieuCirco(departement: string, numero: string | null, c: number): string {
  if (departement === HORS_DE_FRANCE) return `${HORS_DE_FRANCE}, ${rangCirco(c)}`;
  return `${departement}${numero ? ` (${numero})` : ''}, ${rangCirco(c)}`;
}
export const libCirco = (d: Depute) => (d.z === 'hfe_europe' || d.z === 'hfe_hors_europe' ? libLieuCirco(HORS_DE_FRANCE, null, d.c) : libLieuCirco(d.d, d.dn, d.c));
/** Date « 2026-08-05 » → « 5 août 2026 ». */
export function dateFr(iso: string): string {
  const m = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const [y, mo, j] = iso.split('-').map(Number);
  return `${j === 1 ? '1er' : j} ${m[mo - 1]} ${y}`;
}
