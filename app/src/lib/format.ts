export function frNum(n: number | null | undefined, d = 0): string {
  if (n == null || Number.isNaN(n)) return '—';
  return n.toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: d });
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
