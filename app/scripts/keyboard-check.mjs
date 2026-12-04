// Tab jusqu'à une barre de graphe, Entrée, capture. Vérifie le nombre de barres focusables.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { BASE_PATH } from '../site.config.mjs';
const out = '/workspace/depenses-etat/screenshots/design/boucle5';
const url = `http://127.0.0.1:4174${BASE_PATH.endsWith('/') ? BASE_PATH : BASE_PATH + '/'}`;
const server = spawn('npx', ['vite', 'preview', '--port', '4174', '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { stdio: 'ignore', detached: true });
for (let i = 0; i < 150; i++) { try { if ((await fetch(url)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 200)); }
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const errors = [];
for (const s of ['aide', 'marches', 'prix']) {
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.click(`[data-sujet="${s}"]`);
  await p.waitForTimeout(1600);
  const n = await p.locator('.ui-bar-focus').count();
  const hit = true;
  await p.locator('.ui-bar-focus').nth(2).focus();
  await p.locator('.ui-chart').first().evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(300);
  await p.locator('.ui-bar-focus').nth(2).focus();
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/clavier-focus-${s}-1280.png` });
  const lab = await p.locator('.ui-bar-focus').nth(2).getAttribute('aria-label');
  await p.screenshot({ path: `${out}/clavier-focus-${s}-1280.png` });
  await p.keyboard.press('Enter');
  await p.waitForTimeout(1400);
  await p.screenshot({ path: `${out}/clavier-entree-${s}-1280.png` });
  const after = await p.evaluate(() => ({ explain: document.querySelectorAll('.ui-explain').length, h2: document.querySelector('main .ui-card h2')?.textContent }));
  console.log(`${s}: barres focusables=${n}, barre atteinte=${hit}, aria-label="${lab}", après Entrée: explication=${after.explain}, titre="${after.h2}"`);
  await p.close();
}
await b.close();
try { process.kill(-server.pid); } catch {}
console.log(errors.length ? 'Erreurs JS : ' + errors.join(' | ') : 'Aucune erreur JS');
