// Pré-rendu statique : après « vite build », ouvre chaque page dans Chrome (Playwright), attend ses données,
// et enregistre le HTML rendu dans dist/<chemin>/index.html (+ index.md). Génère aussi 404.html, sitemap.xml,
// robots.txt, llms.txt et llms-full.txt, puis vérifie que chaque page est lisible sans JavaScript.
// Pourquoi ce choix : aucune dépendance nouvelle, le HTML est exactement celui que voit l'utilisateur,
// et l'application React reste une SPA qui reprend la main au chargement (même contenu, pas de « cloaking »).
// Usage : node scripts/prerender.mjs   (appelé par « npm run build »)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { BASE_PATH, SITE_URL } from '../site.config.mjs';
import { ROUTES, NOT_FOUND, indexable } from '../src/routes.ts';

const dist = path.resolve(import.meta.dirname, '../dist');
const port = 4199;
const base = BASE_PATH.endsWith('/') ? BASE_PATH : BASE_PATH + '/';
const origin = `http://127.0.0.1:${port}`;
const server = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { cwd: path.resolve(import.meta.dirname, '..'), stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-server.pid); } catch { /* déjà arrêté */ } };
for (let i = 0; i < 80; i++) { try { if ((await fetch(origin + base)).ok) break; } catch { /* attente */ } await new Promise((r) => setTimeout(r, 200)); }

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', colorScheme: 'light' });
const pages = [];
try {
  for (const r of [...ROUTES, NOT_FOUND]) {
    const url = origin + base + (r === NOT_FOUND ? '__page-introuvable__/' : r.path.slice(1));
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForSelector('main h1', { timeout: 15000 });
    await page.waitForTimeout(300);
    const out = await page.evaluate(() => {
      const de = document.documentElement;
      // État figé : thème clair (le script du <head> réapplique le thème choisi au chargement), pas de styles d'exécution.
      de.removeAttribute('data-theme');
      de.removeAttribute('data-ticket-imprime');
      de.removeAttribute('style');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#f3f2ee');
      // Préchargements ajoutés à l'exécution (vue à graphique chargée à la demande) : retirés. main.tsx la demande
      // dès le démarrage ; en indice statique, elle ralentirait le premier affichage (et pointerait vers le serveur local).
      for (const l of document.querySelectorAll('link[rel="modulepreload"][as="script"]')) l.remove();
      // Éléments à shadow DOM (compteurs NumberFlow) : on garde leur valeur en texte.
      for (const el of document.querySelectorAll('*')) {
        if (el.shadowRoot) {
          // Valeur affichée (data-valeur, voir Num) ; jamais le texte brut du shadow DOM, qui contient sa feuille de style.
          const s = document.createElement('span');
          s.className = el.getAttribute('class') || '';
          const texte = [...el.shadowRoot.childNodes].filter((n) => n.nodeName !== 'STYLE').map((n) => n.textContent).join('').trim();
          s.textContent = el.getAttribute('data-valeur') || el.getAttribute('aria-label') || texte;
          el.replaceWith(s);
        }
      }
      // Version Markdown du contenu principal.
      const txt = (n) => n.textContent.replace(/\s+/g, ' ').trim();
      const skip = (el) => el.matches('svg, button, select, input, textarea, script, style, nav, [aria-hidden="true"], .ui-skeleton');
      const md = [];
      const walk = (el) => {
        for (const c of el.children) {
          if (skip(c)) continue;
          const t = c.tagName;
          if (/^H[1-6]$/.test(t)) md.push('#'.repeat(+t[1]) + ' ' + txt(c));
          else if (t === 'P' || t === 'BLOCKQUOTE' || t === 'FIGCAPTION' || t === 'SUMMARY') { const s = txt(c); if (s) md.push((t === 'BLOCKQUOTE' ? '> ' : '') + s); }
          else if (t === 'UL' || t === 'OL') md.push([...c.children].map((li) => '- ' + txt(li)).join('\n'));
          else if (t === 'TABLE') {
            const rows = [...c.querySelectorAll('tr')].map((tr) => [...tr.children].map((x) => txt(x).replace(/\|/g, '/')));
            if (rows.length) {
              const cap = c.querySelector('caption'); if (cap) md.push('**' + txt(cap) + '**');
              const w = Math.max(...rows.map((x) => x.length));
              const head = rows.shift();
              md.push(['| ' + head.join(' | ') + ' |', '|' + ' --- |'.repeat(w), ...rows.map((x) => '| ' + x.join(' | ') + ' |')].join('\n'));
            }
          } else if (c.children.length) walk(c);
          else { const s = txt(c); if (s && s.length > 2) md.push(s); }
        }
      };
      walk(document.querySelector('main'));
      return { html: '<!doctype html>\n' + de.outerHTML, md: md.join('\n\n') };
    });
    pages.push({ r, ...out });
  }
} finally {
  await browser.close();
  stop();
}

const today = new Date().toISOString().slice(0, 10);
const abs = (p) => SITE_URL + p;
const write = (rel, content) => { const f = path.join(dist, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, content); };
const fichierDe = (r) => (r === NOT_FOUND ? '404.html' : path.join(r.path.slice(1), 'index.html'));

// Feuille de style intégrée dans chaque page (environ 10 Ko compressés) : pas de requête qui bloque le premier affichage.
const enLigne = (html) => html.replace(/<link rel="stylesheet"[^>]*href="([^"]+\.css)"[^>]*>/, (_m, href) =>
  `<style>${fs.readFileSync(path.join(dist, href.slice(BASE_PATH.length))).toString().replace(/<\/style/gi, '<\\/style')}</style>`);
for (const { r, html, md } of pages) {
  write(fichierDe(r), enLigne(html));
  if (r !== NOT_FOUND) write(path.join(r.path.slice(1), 'index.md'), `<!-- ${abs(r.path)} -->\n${md}\n\nSource : ${abs(r.canonical ?? r.path)}\n`);
}
// Fichiers CSV de la page Données (copiés depuis data/).
for (const f of ['aide-par-pays.csv', 'ukraine-estimations.csv']) write(path.join('donnees', f), fs.readFileSync(path.resolve(import.meta.dirname, '../../data', f)));

const idx = pages.filter((p) => indexable(p.r));
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${idx.map((p) => `  <url><loc>${abs(p.r.path)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
const bots = ['OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'Claude-SearchBot', 'Claude-User', 'ClaudeBot', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'CCBot'];
write('robots.txt', `# Où va mon argent : site public, données ouvertes. Tous les robots sont autorisés,\n# y compris les robots de recherche et d'entraînement des IA (choix du propriétaire).\nUser-agent: *\nAllow: /\n\n${bots.map((b) => `User-agent: ${b}\nAllow: /`).join('\n\n')}\n\nSitemap: ${abs('/sitemap.xml')}\n`);
const titre = (p) => p.r.title.replace(/ · Où va mon argent$/, '');
write('llms.txt', `# Où va mon argent

> Site citoyen qui explique où va l’argent public français : aide publique au développement (OCDE), marchés publics à offre unique (DECP), prix unitaires relevés dans des marchés, et un simulateur qui additionne tout ce qu’un foyer paie (cotisations, CSG, impôt, TVA, taxes) puis répartit son impôt sur le revenu selon le budget de l’État 2026. Chaque chiffre cite sa source, sa date et sa fiabilité. Contenu en français.

Règles de lecture : les montants d’aide sont en dollars US courants (OCDE) ; une offre unique n’est pas une preuve d’irrégularité ; la répartition du simulateur est une convention de prorata (aucun impôt n’est affecté à une dépense précise) ; la TVA du simulateur est une estimation à partir de la consommation moyenne des ménages (Insee 2025).

## Pages
${idx.filter((p) => ['accueil', 'recap', 'niches', 'retraites', 'deputes', 'eurodeputes', 'aide', 'marches', 'prix', 'argent', 'europe'].includes(p.r.page)).map((p) => `- [${titre(p)}](${abs(p.r.path)}index.md) : ${p.r.description}`).join('\n')}

## Méthode, questions et données
${idx.filter((p) => ['methode', 'questions', 'donnees'].includes(p.r.page)).map((p) => `- [${titre(p)}](${abs(p.r.path)}index.md) : ${p.r.description}`).join('\n')}
- [Tout le texte du site](${abs('/llms-full.txt')})
- [Code source et scripts](https://github.com/BonelliNathan/ou-va-mon-argent)

## Optional
${idx.filter((p) => ['accessibilite', 'facile'].includes(p.r.page)).map((p) => `- [${titre(p)}](${abs(p.r.path)}index.md) : ${p.r.description}`).join('\n')}
`);
write('llms-full.txt', `# Où va mon argent : texte complet\n\n> Toutes les pages indexables du site, en Markdown. Générées le ${today} depuis le HTML pré-rendu.\n\n${idx.map((p) => `---\n\nAdresse : ${abs(p.r.path)}\n\n${p.md}`).join('\n\n')}\n`);

// Vérification : chaque page doit être lisible sans JavaScript.
let ko = 0;
console.log('Page'.padEnd(26), 'mots', 'h1', 'liens', 'canonical');
for (const { r, html } of pages) {
  const body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/g, ' ');
  const words = body.slice(body.indexOf('<body')).replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  const links = (html.match(/<a [^>]*href="(?!#)/g) || []).length;
  const can = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1] ?? '—';
  const bad = h1 !== 1 || (indexable(r) && words < 80) || !html.includes(`<title>${r.title.replace(/&/g, '&amp;')}</title>`);
  if (bad) ko++;
  console.log((bad ? '✗ ' : '  ') + r.path.padEnd(24), String(words).padStart(5), h1, String(links).padStart(4), can);
}
console.log(`\n${pages.length} pages pré-rendues, ${idx.length} indexables (sitemap.xml). ${ko ? ko + ' page(s) en échec' : 'Toutes lisibles sans JavaScript.'}`);
process.exit(ko ? 1 : 0);
