// Audit d'accessibilité automatique (axe-core) sur les 8 vues, mobile et desktop.
// Usage : node scripts/a11y-check.mjs [--dark]  (lance son propre vite preview, comme visual-check ; --dark = thème sombre)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { BASE_PATH } from '../site.config.mjs';
const axe = fs.readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const url = `http://127.0.0.1:4178${BASE_PATH.endsWith('/') ? BASE_PATH : BASE_PATH + '/'}`;
const server = spawn('npx', ['vite', 'preview', '--port', '4178', '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { stdio: 'ignore', detached: true });
for (let i = 0; i < 50; i++) { try { if ((await fetch(url)).ok) break; } catch { /* attente */ } await new Promise((r) => setTimeout(r, 200)); }
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let total = 0;
for (const w of [390, 1280]) {
  const dark = process.argv.includes('--dark');
  const p = await b.newPage({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', colorScheme: dark ? 'dark' : 'light' });
  await p.goto(url, { waitUntil: 'networkidle' });
  const runAxe = async (tag) => {
    await p.waitForTimeout(400);
    await p.addScriptTag({ content: axe });
    const res = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'best-practice'] })).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, ex: v.nodes.slice(0, 2).map((n) => n.target.join(' ') + ' :: ' + (n.failureSummary || '').split('\n')[1]) })));
    total += res.length;
    console.log(`${tag}: ${res.length ? res.map((r) => `\n   [${r.impact}] ${r.id} ×${r.n} — ${r.ex.join(' | ')}`).join('') : 'aucune violation'}`);
  };
  await runAxe(`${w}-accueil`); // page d'accueil ( / ), avant de naviguer vers les sujets
  await p.click('[data-sujet="recap"]');
  await runAxe(`${w}-recap`);
  await p.click('.ui-partage__btn');
  await p.waitForSelector('dialog.pt[open] .pt__apercu img');
  await runAxe(`${w}-recap-partager`);
  await p.keyboard.press('Escape');
  await p.goto(url + 'niches-fiscales/', { waitUntil: 'networkidle' });
  await runAxe(`${w}-niches`);
  await p.goto(url + 'deputes/', { waitUntil: 'networkidle' });
  await p.waitForSelector('.dp-hemi');
  await runAxe(`${w}-deputes`);
  await p.locator('.dp-siege:not([data-vide])').nth(300).click();
  await p.locator('.dp-chip').nth(2).click();
  await runAxe(`${w}-deputes-fiche-filtre`);
  await p.goto(url + 'eurodeputes/', { waitUntil: 'networkidle' });
  await p.waitForSelector('.dp-hemi');
  await runAxe(`${w}-eurodeputes`);
  await p.locator('.dp-siege:not([data-vide])').nth(10).click();
  await runAxe(`${w}-eurodeputes-fiche`);
  await p.click('[data-sujet="europe"]');
  await runAxe(`${w}-europe`);
  await p.click('.ui-hero__metrics .ui-partage__btn');
  await p.waitForSelector('dialog.pt[open] .pt__apercu img');
  await runAxe(`${w}-europe-partager`);
  await p.keyboard.press('Escape');
  for (const s of ['argent', 'aide', 'marches', 'prix']) for (const m of ['simple', 'detaille']) {
    await p.click(s === 'argent' ? '[data-lien-simulateur]' : `[data-sujet="${s}"]`); await p.click(`[data-mode-btn="${m}"]`);
    await runAxe(`${w}-${s}-${m}`);
    // Panneau « Partager » (fenêtre modale) : audit panneau ouvert, puis fermeture.
    if (await p.locator('.ui-hero__metrics .ui-partage__btn').count()) {
      await p.click('.ui-hero__metrics .ui-partage__btn');
      await p.waitForSelector('dialog.pt[open] .pt__apercu img');
      await runAxe(`${w}-${s}-${m}-partager`);
      await p.keyboard.press('Escape');
    }
    // Simulateur : audit à chaque écran du questionnaire, puis sur le résultat.
    if (s === 'argent') {
      const n = m === 'simple' ? 6 : 11;
      for (let q = 0; q < n; q++) {
        if (!(await p.locator('[data-sim-suivant]').count())) break;
        const choix = p.locator('.sim__corps .sim-choix__btn').first();
        if (await choix.count()) await choix.click();
        if (q === 1 || (await p.locator('[data-sim-revenu]').count())) await p.fill('[data-sim-revenu]', '2400').catch(() => {});
        await runAxe(`${w}-parcours-${m}-q${q + 1}`);
        await p.click('[data-sim-suivant]');
      }
      await runAxe(`${w}-parcours-${m}-resultat`);
      await p.click('.sim__aides summary');
      await runAxe(`${w}-parcours-${m}-resultat-aides`);
      await p.click('.ui-hero__metrics .ui-partage__btn');
      await p.waitForSelector('dialog.pt[open] .pt__apercu img');
      await p.click('dialog.pt .pt__formats button >> nth=1');
      await runAxe(`${w}-parcours-${m}-partager-story`);
      await p.keyboard.press('Escape');
    }
  }
}
await b.close();
try { process.kill(-server.pid); } catch { /* déjà arrêté */ }
console.log(`\nTotal violations (types) : ${total}`);
process.exit(total ? 1 : 0);
