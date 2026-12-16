// Partage d'un ticket : modèle de données (lu sur le ticket affiché), choix des chiffres mis en avant, lien,
// et PDF d'une page fabriqué à la main (image JPEG intégrée, sans bibliothèque). Module pur, testé par partage.test.ts.

import { piedDeSources, type SourceId } from './sources.ts';

/** employeur : part payée par l'employeur ; dont : sous-ligne ; repartition : montant imputé par zone, qui ne s'additionne à rien. */
/** sources et estime : lus sur la ligne (data-src, data-estime), sinon sur son groupe ou le ticket ; ils font le pied de l'image. */
export type LigneTicket = { groupe?: string; label: string; valeur: string; n: number | null; employeur?: boolean; dont?: boolean; repartition?: boolean; sources?: SourceId[]; estime?: boolean; garde?: boolean };
export type ModeleTicket = {
  titre: string;
  sous: string;
  total?: { label: string; valeur: string; n: number | null; hint: string; sources?: SourceId[]; estime?: boolean };
  lignes: LigneTicket[];
  lien: string;
};
export type Format = 'carre' | 'story';
export const TAILLES: Record<Format, { w: number; h: number }> = { carre: { w: 1080, h: 1080 }, story: { w: 1080, h: 1920 } };

/** « ≈ 10 618 € », « 15,1 M $ », « 12,3 % » → nombre ; pas de chiffre → null. */
export function lireNombre(t: string): number | null {
  const m = t.replace(/[\u00a0\u202f ]/g, '').replace(/\u2212/g, '-').match(/-?\d+(?:[.,]\d+)?/);
  return m ? Number(m[0].replace(',', '.')) : null;
}

/** Garde une ligne si elle porte un montant ou un mot (« aucun », « comprises ») ; pas « ··· » ni « Calcule-la ». */
export function ligneUtile(valeur: string): boolean {
  return /\d/.test(valeur) || /^(aucun|comprises)$/i.test(valeur.trim());
}

/** Unité affichée après le nombre : « 6 687 M $ » → « M $ ». */
export function unite(valeur: string): string {
  return valeur.replace(/^.*\d/, '').trim();
}

/**
 * Les k lignes mises en avant d'office, dans l'ordre du ticket : d'abord « Ta part… » (le chiffre personnel),
 * puis les plus fortes dans une même unité (celle du total si possible : on ne compare pas des € à des Md€).
 * Hors part employeur, sous-lignes, rapports (« 34,2 / 40,3 »), montants nuls ou négatifs.
 */
export function choisirAvant(lignes: LigneTicket[], k = 2, uniteTotal?: string): number[] {
  const toutes = lignes.map((l, i) => ({ i, l })).filter(({ l }) => !l.employeur && !l.dont && !l.repartition && l.n != null && l.n > 0 && !l.valeur.includes('/'));
  // Lignes « garde » (celles qui portent le calcul du total) : la mise en avant se choisit parmi elles.
  const c = toutes.some(({ l }) => l.garde) ? toutes.filter(({ l }) => l.garde) : toutes;
  const parts = c.filter(({ l }) => /^ta part/i.test(l.label));
  const reste = c.filter((x) => !parts.includes(x));
  const unites = reste.map(({ l }) => unite(l.valeur));
  const freq = (u: string) => unites.filter((x) => x === u).length;
  const u = uniteTotal && freq(uniteTotal) ? uniteTotal : unites.sort((a, b) => freq(b) - freq(a))[0];
  const par = (a: { l: LigneTicket }, b: { l: LigneTicket }) => (b.l.n as number) - (a.l.n as number);
  return [...parts.sort(par), ...reste.filter(({ l }) => unite(l.valeur) === u).sort(par)]
    .slice(0, k).map((x) => x.i).sort((a, b) => a - b);
}

/** Sigles que l'image ne définit pas : une ligne qui en contient un reste sur le site, où une bulle l'explique. */
export const SIGLES_NON_DEFINIS = ['DGCL', 'AFM', 'IRFM', 'DFP', 'HATVP', 'PSR', 'APD', 'COFOG', 'DECP'];

/** Année du ticket, lue dans son titre ou son sous-titre (« Montants officiels 2026 ») ; null si aucune. */
export function anneeDuTicket(titre: string, sous: string): number | null {
  const m = `${titre} ${sous}`.match(/\b(20\d{2})\b/);
  return m ? Number(m[1]) : null;
}

/** Une ligne va sur l'image si elle se comprend seule : aucun sigle non défini, aucune autre année que celle du ticket. */
export function lisibleSurImage(label: string, annee: number | null): boolean {
  if (SIGLES_NON_DEFINIS.some((s) => new RegExp(`\\b${s}\\b`).test(label))) return false;
  if (annee == null) return true;
  return (label.match(/\b20\d{2}\b/g) ?? []).every((a) => Number(a) === annee);
}

/** Adresse publique du site : l'image et le lien partagés la portent, même depuis un aperçu local. */
export const SITE_PUBLIC = 'https://ou-va-mon-argent.fr';

/** Même page et mêmes paramètres, sur l'adresse publique (jamais localhost ni port). */
export function lienPublic(lien: string): string {
  const u = new URL(lien);
  return SITE_PUBLIC + u.pathname + u.search + u.hash;
}

/** Les libellés des lignes gardent tous la même taille : un libellé trop long est raccourci, jamais rapetissé. */
export const LIBELLE_TAILLE_MINI = 1;

/** Plus grande taille (en px, de taille à taille × mini) pour laquelle le texte tient dans max. */
export function taillePolice(largeur: (px: number) => number, max: number, taille: number, mini: number): number {
  let px = taille;
  while (px > taille * mini && largeur(px) > max) px -= 1;
  return px;
}

/** Adresse affichée sur l'image : sans protocole ni paramètres (le lien complet part avec le texte du partage). */
export function urlCourte(lien: string): string {
  try { const u = new URL(lien); return (u.host + u.pathname).replace(/\/$/, ''); } catch { return lien; }
}

export function textePartage(m: ModeleTicket): string {
  const chiffre = m.total ? `${m.total.label} : ${m.total.valeur}` : m.titre;
  return `${chiffre}. Calcule le tien, chiffres sourcés :`;
}

/** Nom de fichier : « ou-va-mon-argent-ton-ticket-carre.png ». */
export function nomFichier(m: ModeleTicket, f: Format, ext: string): string {
  const base = m.titre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `ou-va-mon-argent-${base || 'ticket'}-${f}.${ext}`;
}

/** PDF 1.4 d'une page : l'image JPEG pleine page, et un lien cliquable (rectangle du bas) vers `lien`. */
export function pdfDepuisJpeg(jpeg: Uint8Array, wPx: number, hPx: number, lien: string, zoneLienPx = 170): Uint8Array {
  const W = 432, H = Math.round((432 * hPx) / wPx); // 6 pouces de large
  const hLien = Math.round((zoneLienPx * H) / hPx);
  const enc = new TextEncoder();
  const morceaux: Uint8Array[] = [];
  const offsets: number[] = [];
  let taille = 0;
  const push = (b: Uint8Array | string) => { const u = typeof b === 'string' ? enc.encode(b) : b; morceaux.push(u); taille += u.length; };
  const obj = (n: number, corps: string | Uint8Array[]) => {
    offsets[n] = taille;
    push(`${n} 0 obj\n`);
    if (typeof corps === 'string') push(corps); else corps.forEach(push);
    push('\nendobj\n');
  };
  const contenu = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
  const uri = lien.replace(/[\\()]/g, (c) => '\\' + c);
  push(new Uint8Array([...enc.encode('%PDF-1.4\n%'), 0xe2, 0xe3, 0xcf, 0xd3, 10])); // en-tête + marque binaire
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R /Annots [6 0 R] >>`);
  obj(4, `<< /Length ${contenu.length} >>\nstream\n${contenu}\nendstream`);
  obj(5, [enc.encode(`<< /Type /XObject /Subtype /Image /Width ${wPx} /Height ${hPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`), jpeg, enc.encode('\nendstream')]);
  obj(6, `<< /Type /Annot /Subtype /Link /Rect [0 0 ${W} ${hLien}] /Border [0 0 0] /A << /S /URI /URI (${uri}) >> >>`);
  const xref = taille;
  push(`xref\n0 7\n0000000000 65535 f \n${offsets.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')}`);
  push(`trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(taille);
  let p = 0;
  for (const m of morceaux) { out.set(m, p); p += m.length; }
  return out;
}

/** Pied de l'image : sources du total et des lignes dessinées seulement (jamais celles des lignes retirées). */
export function piedImage(m: ModeleTicket, dessinees: LigneTicket[]): string {
  return piedDeSources([...(m.total ? [m.total] : []), ...dessinees].map((l) => ({ sources: l.sources ?? [], estime: l.estime })));
}
