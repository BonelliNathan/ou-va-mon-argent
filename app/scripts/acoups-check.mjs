// Test anti-à-coups : sur chaque page, clique chaque contrôle (details/summary, boutons, onglets, filtres, barres…)
// et mesure : décalage de mise en page (layout-shift), saut du défilement, déplacement vertical des éléments situés
// au-dessus du point cliqué. Les descendants d'un élément sticky ou fixed sont exclus (ils suivent l'écran).
// Un clic qui change de page est noté « nav » (navigation voulue, pas un à-coup).
// Échoue si un saut dépasse les seuils. usage : node scripts/acoups-check.mjs
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { BASE_PATH } from '../site.config.mjs';

const SEUIL_CLS = 0.01;   // somme des layout-shift non dus à l'utilisateur dans les 700 ms après le clic
const SEUIL_PX = 4;       // déplacement vertical max d'un élément au-dessus du clic, ou du défilement
const port = 4231;
const app = new URL('..', import.meta.url).pathname;
const srv = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { cwd: app, stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-srv.pid); } catch { /* déjà arrêté */ } };
const B = `http://127.0.0.1:${port}${BASE_PATH}`;
for (let i = 0; i < 60; i++) { try { await fetch(B); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }

const PAGES = process.env.PAGES != null ? process.env.PAGES.split(',').filter((x) => x !== '-').map((x) => (x === '/' ? '' : x)) : ['', 'aide/', 'deputes/', 'eurodeputes/', 'europe/', 'marches/', 'prix/', 'mon-argent/', 'mon-argent/detaille/', 'aide/detaille/', 'marches/detaille/', 'methode/', 'questions-frequentes/', 'donnees/'];
// Parcours du simulateur complet : à chaque question, un choix puis « Suivant » (mode simple et détaillé, jusqu'au ticket).
const PARCOURS = { 'mon-argent/': 6, 'mon-argent/detaille/': 11 };
const LARGEURS = [390, 1280];
const SEL = 'summary, button, select, input[type=checkbox], [role=button], [role=tab]';

async function mesurer(p, el, page, w) {
  const tag = await el.evaluate((e) => e.tagName.toLowerCase());
  const nom = await el.evaluate((e) => (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 46));
  await el.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })).catch(() => {});
  // Attendre que le défilement soit stable (2 mesures identiques).
  for (let t = 0, prec = -1; t < 10; t++) { const y = await p.evaluate(() => Math.round(window.scrollY)); if (y === prec) break; prec = y; await p.waitForTimeout(100); }
  await p.waitForTimeout(150);
  const avant = await p.evaluate(() => { window.__marquer(); return { y: window.scrollY, url: location.href, ls: window.__ls.length }; });
  const box = await el.boundingBox();
  if (!box) return false;
  const clicY = avant.y + box.y + box.height / 2;
  if (tag === 'select') { await el.focus(); await p.keyboard.press('ArrowDown'); }
  else {
    // Clic souris aux coordonnées : pas de défilement automatique de Playwright, et le clic atteint l'élément du dessus
    // (ex. la piste d'un interrupteur posée sur la case à cocher), comme un vrai doigt.
    const pt = await el.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await p.mouse.click(pt.x, pt.y);
  }
  await p.waitForTimeout(700);
  const apres = await p.evaluate((cy) => ({ y: window.scrollY, url: location.href, m: window.__mesurer(cy), ls: window.__ls }), clicY);
  const navigation = apres.url.split('#')[0] !== avant.url.split('#')[0];
  const cls = apres.ls.slice(avant.ls).reduce((a, e) => a + e, 0);
  const dScroll = Math.abs(apres.y - avant.y);
  const saut = !navigation && (cls > SEUIL_CLS || dScroll > SEUIL_PX || apres.m.max > SEUIL_PX);
  resultats.push({ page: '/' + page, w, controle: `${tag} « ${nom} »`, cls: +cls.toFixed(4), scroll: Math.round(dScroll), dessus: Math.round(apres.m.max), element: apres.m.qui, navigation, saut });
  { const r = resultats[resultats.length - 1]; console.log(`${r.saut ? 'SAUT' : r.navigation ? 'nav ' : 'ok  '} ${String(r.w).padEnd(4)} ${r.page.padEnd(22)} ${r.controle.padEnd(54)} cls=${r.cls} scroll=${r.scroll}px dessus=${r.dessus}px ${r.element}`); }
  return navigation;
}

// Panneau « Partager » : ouverture, changement de format, case de mise en avant, fermeture (bouton puis Échap).
async function panneauPartage(p, page, w) {
  const btn = p.locator('.ui-hero__metrics .ui-partage__btn');
  if (!(await btn.count())) return;
  await mesurer(p, btn, page + ' (partager)', w);
  await p.waitForSelector('dialog.pt[open] .pt__apercu img');
  for (const sel of ['dialog.pt .pt__formats button >> nth=1', 'dialog.pt .pt__ligne input >> nth=0', 'dialog.pt .pt__formats button >> nth=0', 'dialog.pt .pt__fermer']) {
    const el = p.locator(sel);
    if (await el.count()) await mesurer(p, el, page + ' (partager)', w); // ticket vide : pas de case
  }
  await mesurer(p, btn, page + ' (partager)', w);
  await p.waitForSelector('dialog.pt[open]');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(300);
  if (await p.locator('dialog.pt[open]').count()) resultats.push({ page: '/' + page, w, controle: 'Échap ne ferme pas le panneau', cls: 0, scroll: 0, dessus: 0, element: '', navigation: false, saut: true });
}

const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const resultats = [];
for (const w of LARGEURS) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 600 ? 844 : 900 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => {
    window.__ls = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__ls.push(e.value); }).observe({ type: 'layout-shift', buffered: true });
    window.__marquer = () => {
      let i = 0;
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        el.__acId = i++;
        el.__acTop = r.top + window.scrollY;
        el.__acH = r.height;
      }
    };
    window.__mesurer = (clicY) => {
      let max = 0; let qui = '';
      for (const el of document.querySelectorAll('body *')) {
        if (el.__acId == null) continue;
        const r = el.getBoundingClientRect();
        if (r.height === 0) continue;
        if (el.__acTop + el.__acH > clicY) continue; // seulement ce qui est entièrement au-dessus du clic
        // Collé à l'écran (élément ou ancêtre sticky/fixed) : suit le défilement, déjà compté par dScroll.
        let ancre = el;
        let colle = false;
        while (ancre && ancre !== document.body) {
          const pos = getComputedStyle(ancre).position;
          if (pos === 'fixed' || pos === 'sticky') { colle = true; break; }
          ancre = ancre.parentElement;
        }
        if (colle) continue;
        const d = Math.abs(r.top + window.scrollY - el.__acTop);
        if (d > max) { max = d; qui = el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0] : ''); }
      }
      return { max, qui };
    };
  });
  for (const page of PAGES) {
    const p = await ctx.newPage();
    await p.goto(B + page, { waitUntil: 'networkidle' });
    await p.waitForTimeout(1500);
    const n = await p.locator(SEL).count();
    // Hémicycle : 577 sièges identiques. On en teste un échantillon (extrémités, quarts, un siège vide), pas les 577.
    const nSieges = await p.locator('.dp-siege').count();
    const echantillons = nSieges ? new Set([0, Math.floor((nSieges - 1) / 4), Math.floor((nSieges - 1) / 2), Math.floor((3 * (nSieges - 1)) / 4), nSieges - 1]) : new Set();
    let siegesVus = 0, videVu = false;
    for (let k = 0; k < n; k++) {
      let el = p.locator(SEL).nth(k);
      if (!(await el.isVisible().catch(() => false))) continue;
      const estSiege = await el.evaluate((e) => e.classList.contains('dp-siege')).catch(() => false);
      if (estSiege) {
        const vide = await el.evaluate((e) => e.getAttribute('data-vide') != null);
        const garder = echantillons.has(siegesVus) || (vide && !videVu);
        if (vide) videVu = true;
        siegesVus++;
        if (!garder) continue;
      }
      // « Partager » ouvre une fenêtre modale : testé à part (ouverture, réglages, fermeture), voir plus bas.
      if (await el.evaluate((e) => !!e.closest('.ui-partage, dialog')).catch(() => false)) continue;
      // Case à cocher masquée (interrupteur) : viser le libellé visible, comme un vrai clic.
      const masque = await el.evaluate((e) => {
        const r = e.getBoundingClientRect();
        const s = getComputedStyle(e);
        return e.tagName === 'INPUT' && (r.width <= 2 || r.height <= 2 || s.opacity === '0');
      }).catch(() => false);
      if (masque) {
        const handle = await el.evaluateHandle((e) => e.closest('label') || e.parentElement);
        const alt = handle.asElement();
        if (alt) el = alt;
      }
      const navigation = await mesurer(p, el, page, w);
      if (navigation) { await p.goto(B + page, { waitUntil: 'networkidle' }); await p.waitForTimeout(1200); }
      if (await el.evaluate((e) => e.tagName === 'SELECT').catch(() => false)) await p.keyboard.press('Escape');
    }
    await panneauPartage(p, page, w);
    await p.close();
  }
  for (const [page, n] of Object.entries(PARCOURS)) {
    if (process.env.PARCOURS === '0') break;
    const p = await ctx.newPage();
    await p.goto(B + page, { waitUntil: 'networkidle' });
    await p.waitForTimeout(1200);
    for (let q = 0; q < n; q++) {
      const choix = p.locator('.sim__corps .sim-choix__btn').first();
      if (await choix.count()) await mesurer(p, choix, page + ' (parcours)', w);
      // Dernier « Suivant » : le questionnaire cède la place au ticket (changement de vue voulu, pas un à-coup).
      if (q < n - 1) await mesurer(p, p.locator('[data-sim-suivant]'), page + ' (parcours)', w);
      else { await p.click('[data-sim-suivant]'); await p.waitForSelector('[data-sim-modifier]'); await p.waitForTimeout(1800); }
    }
    // Fin de parcours : le ticket est seul à l'écran, focus dessus, puis les contrôles du ticket sont testés.
    if (await p.locator('[data-sim]').count()) throw new Error(page + ' : le questionnaire est encore affiché à la fin');
    if (!(await p.evaluate(() => document.activeElement?.id === 'ton-ticket'))) throw new Error(page + ' : le focus n’est pas sur le ticket');
    for (const sel of ['.sim__aides summary']) { const el = p.locator(sel); if (await el.count()) await mesurer(p, el, page + ' (fin)', w); }
    await panneauPartage(p, page + ' (fin)', w);
    await p.click('[data-sim-modifier]');
    await p.waitForSelector('[data-sim] [data-sim-suivant]');
    if (await p.locator('.ui-hero__metrics').count()) throw new Error(page + ' : le ticket reste affiché pendant les questions');
    await p.close();
  }
  await ctx.close();
}
await b.close();
stop();
const sauts = resultats.filter((r) => r.saut);
if (process.env.RESUME) for (const r of resultats) console.log(`${r.saut ? 'SAUT' : r.navigation ? 'nav ' : 'ok  '} ${String(r.w).padEnd(4)} ${r.page.padEnd(22)} ${r.controle.padEnd(54)} cls=${r.cls} scroll=${r.scroll}px dessus=${r.dessus}px ${r.element}`);
console.log(`\n${resultats.length} clics testés, ${sauts.length} à-coups`);
process.exit(sauts.length ? 1 : 0);
