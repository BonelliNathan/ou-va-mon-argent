// Captures headless + test d'overflow horizontal.
// Usage : node scripts/visual-check.mjs <url> <dossierSortie> [--no-shots]
// Sort en code 1 si un débordement horizontal est détecté.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

import { spawn } from 'node:child_process';
import { BASE_PATH } from '../site.config.mjs';
// Sans URL (ou avec « serve ») : lance son propre `vite preview` sur un port dédié, pour ne jamais tester un build périmé.
let server = null;
let url = process.argv[2];
if (!url || url === 'serve') {
  url = `http://127.0.0.1:4179${BASE_PATH.endsWith('/') ? BASE_PATH : BASE_PATH + '/'}`;
  server = spawn('npx', ['vite', 'preview', '--port', '4179', '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { stdio: 'ignore', detached: true });
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(url); if (r.ok) break; } catch { /* pas encore prêt */ }
    await new Promise((r) => setTimeout(r, 200));
  }
}
const out = process.argv[3] || 'shots';
const noShots = process.argv.includes('--no-shots');
fs.mkdirSync(out, { recursive: true });
const WIDTHS = [360, 390, 768, 1280, 1440];
const SUJETS = ['argent', 'aide', 'marches', 'prix'];
const MODES = ['Simple', 'Détaillé'];

async function setSujet(page, s) {
  if (s === 'argent') { // le simulateur est atteint par le bouton « Où va mon argent ? » de l'en-tête
    await page.locator('[data-lien-simulateur]').first().click();
    return;
  }
  await page.locator(`[data-sujet="${s}"]`).first().click();
}
async function setMode(page, m) {
  // depuis le pré-rendu, le mode est un lien (« /aide/detaille/ ») marqué data-mode-btn="simple|detaille"
  const v = m === 'Simple' ? 'simple' : 'detaille';
  const btn = page.locator(`[data-mode-btn="${v}"], [data-mode-btn="${m}"]`);
  if (await btn.count()) await btn.first().click();
  else await page.getByRole('link', { name: m, exact: true }).or(page.getByRole('button', { name: m, exact: true })).first().click();
  await page.waitForLoadState('networkidle');
}

const mesureOverflow = () => {
  const vw = document.documentElement.clientWidth;
  const doc = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  const bad = [];
  // éléments qui dépassent le viewport, sauf s'ils sont dans un conteneur à scroll horizontal volontaire
  const inScroller = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll' || cs.overflowX === 'hidden' || cs.overflowX === 'clip') && p !== document.body && p !== document.documentElement) return true;
    }
    return false;
};
for (const el of document.querySelectorAll('body *')) {
  const rc = el.getBoundingClientRect();
  if (rc.width === 0 || rc.height === 0) continue;
  if ((rc.right > vw + 1 || rc.left < -1) && !inScroller(el)) {
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed' && cs.visibility === 'hidden') continue;
    bad.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').slice(0, 2).join('.') : ''} [${Math.round(rc.left)}→${Math.round(rc.right)}]`);
  }
}
// textes tronqués non voulus : éléments avec scrollWidth > clientWidth et overflow visible
return { vw, doc, overflow: doc > vw + 1, bad: bad.slice(0, 8), nbad: bad.length };
};

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const report = [];
for (const w of WIDTHS) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  { // page d'accueil ( / ), mesurée avant de naviguer vers les sujets
    await page.waitForTimeout(500);
    const r = await page.evaluate(mesureOverflow);
    report.push({ tag: `${w}-accueil`, ...r });
    if (!noShots) await page.screenshot({ path: path.join(out, `${w}-accueil.png`), fullPage: true });
  }
  { // /europe/ et /deputes/ (pas de mode Simple/Détaillé)
    for (const s of ['europe', 'deputes', 'eurodeputes']) {
      const lien = page.locator(`[data-sujet="${s}"]`);
      if (await lien.count()) await lien.first().click();
      else await page.goto(url + s + '/', { waitUntil: 'networkidle' });
      await page.waitForLoadState('networkidle');
      if (s === 'deputes' || s === 'eurodeputes') await page.waitForSelector('.dp-hemi');
      await page.waitForTimeout(500);
      const r = await page.evaluate(mesureOverflow);
      report.push({ tag: `${w}-${s}`, ...r });
      if (!noShots) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({ path: path.join(out, `${w}-${s}.png`), fullPage: true });
        if (s === 'deputes' && (w === 390 || w === 1280)) await page.screenshot({ path: path.join(out, `${w}-${s}-ecran.png`) });
      }
    }
  }
  for (const s of SUJETS) {
    for (const m of MODES) {
      await setSujet(page, s);
      await setMode(page, m);
      await page.waitForTimeout(500);
      const r = await page.evaluate(mesureOverflow);
      const tag = `${w}-${s}-${m === 'Simple' ? 'simple' : 'detaille'}`;
      report.push({ tag, ...r });
      if (!noShots) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({ path: path.join(out, `${tag}.png`), fullPage: true });
        if (w === 390 || w === 1280) await page.screenshot({ path: path.join(out, `${tag}-ecran.png`) });
      }
    }
  }
  await ctx.close();
}
await browser.close();
if (server) { try { process.kill(-server.pid); } catch { /* serveur déjà arrêté */ } }
let fail = 0;
for (const r of report) {
  const ko = r.overflow || r.nbad > 0;
  if (ko) fail++;
  console.log(`${ko ? 'KO' : 'ok'}  ${r.tag.padEnd(24)} doc=${r.doc} vw=${r.vw} éléments_hors_cadre=${r.nbad}${r.nbad ? ' : ' + r.bad.join(', ') : ''}`);
}
fs.writeFileSync(path.join(out, 'overflow-report.json'), JSON.stringify(report, null, 2));
console.log(`\n${report.length - fail}/${report.length} vues sans débordement`);
process.exit(fail ? 1 : 0);
