// Capture mobile d'une zone de page, sur le build local servi par `vite preview`.
// Usage : node scripts/capture.mjs <chemin> <sélecteur CSS> <fichier.png> [--sombre] [--ouvrir] [--largeur=360] [--port=4251] [--jusqua=<sélecteur>]
// --jusqua=<sélecteur> étend la capture du haut de la zone jusqu'au bas de cet élément (section de texte : titre → dernier paragraphe).
// --ouvrir déplie les <details> de la zone avant la capture.
// --hote=<origine> capture un site déjà en ligne (ex. https://ou-va-mon-argent.fr) au lieu du build local.
// --cliquer=<sélecteur> clique d'abord sur cet élément (ex. bouton « Partager ») et attend que la zone soit visible.
import { chromium } from 'playwright-core';
import { BASE_PATH } from '../site.config.mjs';

const [chemin, selecteur, sortie, ...options] = process.argv.slice(2);
if (!chemin || !selecteur || !sortie) {
  console.error('usage : node scripts/capture.mjs <chemin> <sélecteur> <fichier.png> [--sombre] [--ouvrir] [--largeur=360] [--port=4251]');
  process.exit(1);
}
const option = (nom, defaut) => options.find((o) => o.startsWith(`--${nom}=`))?.split('=')[1] ?? defaut;
const largeur = Number(option('largeur', 360));
const port = option('port', '4251');

const navigateur = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const page = await navigateur.newPage({
  viewport: { width: largeur, height: 740 }, deviceScaleFactor: 2,
  colorScheme: options.includes('--sombre') ? 'dark' : 'light', reducedMotion: 'reduce',
});
const hote = option('hote', `http://localhost:${port}${BASE_PATH.replace(/\/$/, '')}`);
await page.goto(`${hote}${chemin}`, { waitUntil: 'networkidle' });
const clic = option('cliquer', '');
if (clic) await page.locator(clic).first().click();
const zone = page.locator(selecteur).first();
if (clic) { await zone.waitFor({ state: 'visible' }); await page.waitForTimeout(500); }
if (options.includes('--ouvrir')) await zone.evaluate((el) => el.querySelectorAll('details').forEach((d) => { d.open = true; }));
// Capture sur la page entière, découpée à la zone : l'en-tête collant ne recouvre pas la zone.
const boite = await zone.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height }; });
const fin = option('jusqua', '');
if (fin) boite.height = await page.locator(fin).first().evaluate((el, haut) => el.getBoundingClientRect().bottom + scrollY - haut, boite.y);
await page.screenshot({ path: sortie, fullPage: true, clip: { x: 0, y: Math.max(0, boite.y - 8), width: largeur, height: boite.height + 16 } });
const debord = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
console.log(`${sortie} : débordement horizontal ${debord} px`);
await navigateur.close();
