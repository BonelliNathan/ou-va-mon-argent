// Audit scripté de dist/ après `npm run build` : adresse publique, canonical, og:url, sitemap, assets et CNAME.
// Usage : node scripts/audit-dist.mjs   (échoue avec le code 1 au premier défaut relevé)
import fs from 'node:fs';
import path from 'node:path';
import { BASE_PATH, SITE_URL } from '../site.config.mjs';

const dist = path.resolve(import.meta.dirname, '../dist');
const defauts = [];
const verifier = (ok, message) => { if (!ok) defauts.push(message); };
const lire = (f) => fs.readFileSync(path.join(dist, f), 'utf8');
const fichiers = (dossier) => fs.readdirSync(dossier, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? fichiers(path.join(dossier, e.name)) : [path.join(dossier, e.name)]));
const TEXTES = /\.(html|xml|txt|md|json|js|css|svg|webmanifest)$/;

const sitemap = lire('sitemap.xml');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
verifier(urls.length > 0, 'sitemap vide');
for (const u of urls) verifier(u.startsWith(SITE_URL + '/'), `sitemap : ${u}`);

const pages = fichiers(dist).filter((f) => f.endsWith('.html'));
let canoniques = 0, ogUrls = 0;
for (const f of pages) {
  const html = fs.readFileSync(f, 'utf8');
  const rel = path.relative(dist, f);
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  const ogUrl = html.match(/<meta property="og:url" content="([^"]+)"/)?.[1];
  if (canonical) { canoniques++; verifier(canonical.startsWith(SITE_URL + '/'), `${rel} canonical : ${canonical}`); }
  if (ogUrl) { ogUrls++; verifier(ogUrl.startsWith(SITE_URL + '/'), `${rel} og:url : ${ogUrl}`); }
  for (const m of html.matchAll(/(?:href|src)="(\/[^"/][^"]*|\.{1,2}\/[^"]*)"/g)) {
    if (/\.(js|css|woff2|png|svg|json)(\?|$)/.test(m[1])) verifier(m[1].startsWith(BASE_PATH) && !m[1].startsWith('../') && !m[1].startsWith('./'), `${rel} asset hors de la racine : ${m[1]}`);
  }
  verifier(!/(?:href|src)="\.{1,2}\//.test(html), `${rel} : chemin relatif`);
}
let github = 0;
for (const f of fichiers(dist).filter((f) => TEXTES.test(f))) {
  if (fs.readFileSync(f, 'utf8').includes('github.io')) { github++; verifier(false, `github.io dans ${path.relative(dist, f)}`); }
}
verifier(fs.existsSync(path.join(dist, 'CNAME')) && lire('CNAME').trim() === new URL(SITE_URL).hostname, 'dist/CNAME absent ou différent du domaine');

console.log(`sitemap : ${urls.length} URL ; pages HTML : ${pages.length} (canonical ${canoniques}, og:url ${ogUrls}) ; fichiers avec github.io : ${github}`);
if (defauts.length) { console.error(defauts.slice(0, 30).join('\n')); console.error(`${defauts.length} défaut(s)`); process.exit(1); }
console.log('Audit de dist/ : 0 défaut.');
