// Blocs numérotés du ticket de la France, dans l'ordre d'affichage (« Et toi ? » n'est pas numéroté).
// La phrase d'introduction tire son nombre de blocs de cette liste.
export const BLOCS_TICKET = [
  'Ce que l’État encaisse',
  'Ce qu’il dépense',
  'Déficit et dette',
  'L’Union européenne',
  'Aide à l’étranger',
  'Achats publics',
  'L’Assemblée nationale',
] as const;

export function nombreEnLettres(n: number): string {
  const mots = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'];
  return mots[n] ?? String(n);
}
