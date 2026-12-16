// Sources citées au pied des images de partage. Chaque ligne d'un ticket porte ses sources (data-src) ;
// le pied de l'image cite seulement celles des lignes réellement dessinées (voir piedDeSources).

/** Libellé court de chaque source, dans l'ordre où le pied de page les cite. */
export const SOURCES = {
  lfi2026: 'loi de finances 2026 (art. 147)',
  lfi2026EtatB: 'loi de finances 2026 (état B)',
  budgetVert: 'budget vert du projet de loi de finances 2026',
  plrg2025: 'projet de loi de résultats de la gestion 2025',
  eurostat: 'Eurostat',
  jauneUe: 'annexe « Relations financières avec l’UE » du projet de loi de finances 2027',
  ocde: 'OCDE (DAC1 et DAC2A)',
  bce: 'BCE',
  insee: 'Insee',
  decp: 'données des achats publics (DECP)',
  achats: 'documents d’achat publiés par les acheteurs',
  impots: 'impots.gouv',
  urssaf: 'Urssaf',
  an: 'Assemblée nationale, fiche de synthèse n° 7 (janvier 2026) et budget 2026 de l’Assemblée',
  pe: 'statut des députés européens, mesures d’application et barème des fonctionnaires',
} as const;
export type SourceId = keyof typeof SOURCES;
const ORDRE = Object.keys(SOURCES) as SourceId[];

export function estSource(id: string): id is SourceId {
  return id in SOURCES;
}

/** « a b » (attribut data-src) → identifiants connus ; une clé inconnue est une erreur de code, pas une source. */
export function lireSources(attribut: string | null | undefined): SourceId[] {
  const ids = (attribut ?? '').split(/\s+/).filter(Boolean);
  const inconnue = ids.find((id) => !estSource(id));
  if (inconnue) throw new Error(`Source inconnue : ${inconnue}`);
  return ids as SourceId[];
}

/** Pied de page : sources des lignes affichées, sans doublon, dans l'ordre du registre ; « Estimation » seulement si une ligne est estimée. */
export function piedDeSources(lignes: { sources: SourceId[]; estime?: boolean }[]): string {
  const ids = ORDRE.filter((id) => lignes.some((l) => l.sources.includes(id)));
  if (ids.length === 0) return '';
  const debut = `${ids.length > 1 ? 'Sources' : 'Source'} : ${ids.map((id) => SOURCES[id]).join(', ')}.`;
  return lignes.some((l) => l.estime) ? `${debut} Estimation.` : debut;
}
