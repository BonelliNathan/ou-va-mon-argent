// Pages de texte (méthode, questions fréquentes, données, accessibilité, lecture facile).
// Source unique : app/content/*.md, rendus ici en HTML et copiés tels quels en .md par le pré-rendu.
import { marked } from 'marked';
import type { Page } from '../routes';
import { remplirMarqueurs } from '../lib/faqChiffres';

const SOURCES = import.meta.glob('../../content/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const FICHIER: Partial<Record<Page, string>> = {
  methode: 'methode', questions: 'questions-frequentes', donnees: 'donnees', accessibilite: 'accessibilite', facile: 'lecture-facile', introuvable: 'introuvable',
};
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export function markdownDe(page: Page): string {
  return SOURCES[`../../content/${FICHIER[page]}.md`] ?? '';
}

const AVEC_SOMMAIRE: Page[] = ['methode', 'questions'];

/** « Mon argent : la répartition » → « mon-argent-la-repartition » (ancre stable, sans accents). */
export function ancre(t: string): string {
  return t.replace(/<[^>]+>/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/&[a-z]+;|&#\d+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Titres : espace insécable avant « ? ! : ; » et mots à trait d'union insécables (« donne-t-il » ne se coupe pas). */
function titres(html: string): string {
  return html.replace(/<(h[1-4])([^>]*)>([\s\S]*?)<\/\1>/g, (_m, h, attrs, txt: string) => {
    const t = txt.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/(« )/g, '«\u00a0')
      .replace(/(^|[\s>(«\u00a0])([\p{L}’']+(?:-[\p{L}’']+)+)/gu, '$1<span class="ui-nowrap">$2</span>');
    return `<${h}${attrs}>${t}</${h}>`;
  });
}

/** Sommaire en tête (liens d'ancre) et lien « Retour en haut » à la fin de chaque section. */
function sommaire(html: string): string {
  const items: { id: string; t: string }[] = [];
  let out = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_m, t: string) => {
    const id = ancre(t);
    items.push({ id, t });
    const retour = items.length > 1 ? '<p class="ui-toplink"><a href="#haut">Retour en haut</a></p>' : '';
    return `${retour}<h2 id="${id}" tabindex="-1">${t}</h2>`;
  });
  if (items.length < 4) return html;
  out += '<p class="ui-toplink"><a href="#haut">Retour en haut</a></p>';
  const nav = `<nav class="ui-sommaire" aria-labelledby="sommaire-titre"><p class="ui-sommaire__titre" id="sommaire-titre">Sommaire</p><ol>${items.map((i) => `<li><a href="#${i.id}">${i.t.replace(/<[^>]+>/g, '').replace(/ ([?!:;»])/g, '\u00a0$1')}</a></li>`).join('')}</ol></nav>`;
  // Après le titre et toute l'introduction (encadré, paragraphes) : juste avant la première section.
  const i = out.indexOf('<h2 id=');
  return i < 0 ? out : out.slice(0, i) + nav + out.slice(i);
}

/** Version mobile d'un tableau : une fiche par ligne, en liste de définitions (dl/dt/dd), lisible ligne à ligne. */
function fiches(html: string): string {
  return html.replace(/<div class="ui-table-wrap"[^>]*><table class="ui-table">([\s\S]*?)<\/table><\/div>/g, (bloc, corps: string) => {
    const tetes = [...(corps.match(/<thead>([\s\S]*?)<\/thead>/)?.[1] ?? '').matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1]);
    const lignes = [...(corps.match(/<tbody>([\s\S]*?)<\/tbody>/)?.[1] ?? '').matchAll(/<tr>([\s\S]*?)<\/tr>/g)]
      .map((m) => [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => c[1]));
    if (!tetes.length || !lignes.length) return bloc;
    const dl = lignes.map((l) => `<li class="ui-fiche"><dl>${l.map((c, i) => `<dt>${tetes[i] ?? ''}</dt><dd>${c}</dd>`).join('')}</dl></li>`).join('');
    return `${bloc}<ul class="ui-fiches">${dl}</ul>`;
  });
}

export function ContentPage({ page }: { page: Page }) {
  let html = (marked.parse(remplirMarqueurs(markdownDe(page)), { async: false }) as string)
    // Liens internes « /methode/ » : ajout du chemin de base. Liens externes : annoncés comme tels.
    .replace(/href="\/(?!\/)/g, `href="${BASE}/`)
    .replace(/<table>/g, '<div class="ui-table-wrap" tabindex="0" role="region" aria-label="Tableau"><table class="ui-table">')
    .replace(/<\/table>/g, '</table></div>')
    .replace(/<th>/g, '<th scope="col">')
    .replace(/<h1>/, '<h1 id="haut" tabindex="-1">');
  if (AVEC_SOMMAIRE.includes(page)) html = sommaire(html);
  html = titres(html);
  if (page === 'donnees') html = fiches(html);
  return (
    <div className="ui-container">
      <article className={`ui-prose ui-prose--${page}${page === 'facile' ? ' ui-prose--facile' : ''}`} dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
