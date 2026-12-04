// Captures « au-dessus de la ligne de flottaison » (viewport) et pleine page, thème clair, 390 et 1280 px.
// Usage : node scripts/shots-v2.mjs <dossierSortie> [--full] [--sim=<impôt>]
// Lance son propre `vite preview` (port 4181) pour ne jamais capturer un build périmé.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const out = process.argv[2] || '../screenshots/design/v2/tmp';
const full = process.argv.includes('--full');
const simArg = process.argv.find((a) => a.startsWith('--sim='));
const url = 'http://127.0.0.1:4181/';
const server = spawn('npx', ['vite', 'preview', '--port', '4181', '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { stdio: 'ignore', detached: true });
for (let i = 0; i < 60; i++) { try { if ((await fetch(url)).ok) break; } catch { /* attente */ } await new Promise((r) => setTimeout(r, 200)); }
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const SUJETS = ['argent', 'aide', 'marches', 'prix'];
const MODES = [['simple', 'Simple'], ['detaille', 'Détaillé']];
for (const w of [390, 1280]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 600 ? 844 : 900 }, deviceScaleFactor: 2, colorScheme: 'light' });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.setItem('ovma-theme', 'light'));
  for (const s of SUJETS) {
    const btn = page.locator(`[data-sujet="${s}"]`);
    if (!(await btn.count())) continue;
    for (const [m, label] of MODES) {
      await btn.first().click();
      await page.locator(`[data-mode-btn="${m}"]`).first().click().catch(async () => page.getByRole('button', { name: label, exact: true }).first().click());
      if (simArg && s === 'argent') {
        const f = page.locator('[data-sim-impot]');
        if (await f.count()) { await f.first().fill(simArg.split('=')[1]); }
      }
      await page.waitForTimeout(2200);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(out, `${s}-${m}-${w}.png`) });
      if (full) await page.screenshot({ path: path.join(out, `${s}-${m}-${w}-page.png`), fullPage: true });
    }
  }
  // Mode « salaire » : couple, 2 enfants, 36 000 € et 30 000 € bruts par an.
  if (simArg) {
    await page.locator('[data-sujet="argent"]').first().click();
    await page.locator('[data-mode-btn="simple"]').first().click();
    await page.locator('[data-sim-mode="salaire"]').first().click();
    await page.locator('[data-sim-situation]').selectOption('couple');
    await page.getByLabel('Enfants à charge').selectOption('2');
    await page.locator('[data-sim-brut]').fill('36000');
    await page.getByLabel('Salaire brut annuel, conjoint (€)').fill('30000');
    await page.waitForTimeout(2200);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(out, `argent-salaire-${w}.png`) });
    if (full) await page.screenshot({ path: path.join(out, `argent-salaire-${w}-page.png`), fullPage: true });
  }
  await ctx.close();
}
await browser.close();
try { process.kill(-server.pid); } catch { /* déjà arrêté */ }
console.log('captures dans', out);
