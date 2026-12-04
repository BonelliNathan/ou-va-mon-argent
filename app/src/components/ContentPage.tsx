// Pages de texte (méthode, questions fréquentes, données, accessibilité, lecture facile).
// Source unique : app/content/*.md, rendus ici en HTML et copiés tels quels en .md par le pré-rendu.
import { marked } from 'marked';
import type { Page } from '../routes';

const SOURCES = import.meta.glob('../../content/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const FICHIER: Partial<Record<Page, string>> = {
  methode: 'methode', questions: 'questions-frequentes', donnees: 'donnees', accessibilite: 'accessibilite', facile: 'lecture-facile', introuvable: 'introuvable',
};
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export function markdownDe(page: Page): string {
  return SOURCES[`../../content/${FICHIER[page]}.md`] ?? '';
}

export function ContentPage({ page }: { page: Page }) {
  const html = (marked.parse(markdownDe(page), { async: false }) as string)
    // Liens internes « /methode/ » : ajout du chemin de base. Liens externes : annoncés comme tels.
    .replace(/href="\/(?!\/)/g, `href="${BASE}/`)
    .replace(/<table>/g, '<div class="ui-table-wrap" tabindex="0" role="region" aria-label="Tableau"><table class="ui-table">')
    .replace(/<\/table>/g, '</table></div>')
    .replace(/<th>/g, '<th scope="col">');
  return (
    <div className="ui-container">
      <article className={`ui-prose ui-prose--${page}${page === 'facile' ? ' ui-prose--facile' : ''}`} dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
