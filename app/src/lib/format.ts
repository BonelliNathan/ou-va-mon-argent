/** Espace fine insécable (U+202F) : séparateur des milliers, comme le recommande l'Imprimerie nationale. */
export const ESPACE_FINE = '\u202f';

/** Seule fonction de formatage des nombres du site : « 1 714 », « 15 074,5 », « −3,4 ».
 *  Milliers groupés dès 4 chiffres avec une espace fine insécable, virgule décimale, signe moins typographique.
 *  Écrite à la main pour donner le même résultat partout (Chrome ne groupe pas toujours les nombres à 4 chiffres). */
export function frNum(n: number | null | undefined, d = 0): string {
  if (n == null || Number.isNaN(n)) return '—';
  if (!Number.isFinite(n)) return n > 0 ? '∞' : '−∞';
  const neg = n < 0;
  const [ent, dec] = Math.abs(n).toFixed(d).split('.');
  const groupe = ent.replace(/\B(?=(\d{3})+(?!\d))/g, ESPACE_FINE);
  const zero = /^0+$/.test(ent + (dec ?? ''));
  return `${neg && !zero ? '−' : ''}${groupe}${dec ? ',' + dec : ''}`;
}

/** Nombre de parts du quotient familial : « 3 parts », « 2,5 parts » (décimale seulement si nécessaire). */
export function frParts(n: number): string {
  return frNum(n, Number.isInteger(n) ? 0 : 1);
}

const PETITS = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'et', 'en', 'au', 'aux', 'sur', 'sous', "d'", "l'"]);
/** Affichage : « COMMUNE DE SAINT DENIS » → « Commune de Saint Denis ». Ne touche pas un texte déjà en casse mixte. */
export function casseTitre(s: string): string {
  if (!s || s !== s.toUpperCase() || !/[A-Z]/.test(s)) return s;
  return s
    .toLowerCase()
    .split(/(\s+|-|')/)
    .map((w, i) => (i > 0 && PETITS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join('')
    .replace(/\b(Chu|Chr|Cnrs|Ugap|Sncf|Ratp|Ccas|Sdis|Sivom|Sivu|Opac|Oph|Sem|Spl|Ehpad|Gip|Resah|Uniha|Ile)\b/g, (m) => (m === 'Ile' ? 'Île' : m.toUpperCase()));
}

const MOTS_OUTILS = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'et', 'à', 'au', 'aux', 'en', 'sur', 'pour', 'par', 'd', 'l']);

const majuscule = (mot: string) => mot.charAt(0).toUpperCase() + mot.slice(1);

/** Un texte saisi tout en majuscules (« CHARGE DE MISSION, MAIRIE DE PARIS ») passe en casse de titre ; sinon il reste tel quel. */
export function casseLisible(texte: string): string {
  if (!/\p{Lu}/u.test(texte) || texte !== texte.toUpperCase()) return texte;
  let premier = true;
  return texte.toLowerCase().replace(/\p{L}+/gu, (mot) => {
    const garder = !premier && MOTS_OUTILS.has(mot);
    premier = false;
    return garder ? mot : majuscule(mot);
  });
}
