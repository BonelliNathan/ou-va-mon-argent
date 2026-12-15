// Garde-fou SEO : chaque page pré-rendue a un seul <h1>, et deux pages n'ont jamais le même (Google lit alors deux pages pour une).
export type H1DePage = { chemin: string; h1: string[] };

const normaliser = (t: string) => t.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

/** Liste les problèmes de H1 : page sans H1, page avec plusieurs H1, H1 partagé entre deux pages. Vide = tout va bien. */
export function problemesDeH1(pages: H1DePage[]): string[] {
  const problemes: string[] = [];
  const parTexte = new Map<string, string[]>();
  for (const { chemin, h1 } of pages) {
    if (h1.length !== 1) problemes.push(`${chemin} : ${h1.length} balises h1 (une seule attendue)`);
    for (const t of h1) parTexte.set(normaliser(t), [...(parTexte.get(normaliser(t)) ?? []), chemin]);
  }
  for (const [texte, chemins] of parTexte) {
    if (chemins.length > 1) problemes.push(`H1 en double « ${texte} » : ${chemins.join(', ')}`);
  }
  return problemes;
}
