// Vérifie le flou résiduel du titre du hero (animation mot par mot) 2 s après chargement / changement de sujet.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { BASE_PATH } from '../site.config.mjs';
const url = `http://127.0.0.1:4175${BASE_PATH.endsWith('/') ? BASE_PATH : BASE_PATH + '/'}`;
const server = spawn('npx', ['vite', 'preview', '--port', '4175', '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { stdio: 'ignore', detached: true });
for (let i = 0; i < 150; i++) { try { if ((await fetch(url)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 200)); }
console.log('bundle servi :', (await (await fetch(url)).text()).match(/assets\/index-[^"]+\.js/)[0]);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
await p.goto(url, { waitUntil: 'networkidle' });
const state = () => p.evaluate(() => [...document.querySelectorAll('.ui-hero h1 .w')].map((w) => { const cs = getComputedStyle(w); return `${w.textContent.trim()}=${cs.filter}/${(+cs.opacity).toFixed(2)}`; }).join(' ; '));
await p.waitForTimeout(2000);
console.log('aide (2 s) :', await state());
await p.screenshot({ path: '/workspace/depenses-etat/screenshots/design/boucle5/hero-aide-390-2s.png', clip: { x: 0, y: 0, width: 390, height: 420 } });
for (const s of ['marches', 'prix']) {
  await p.click(`[data-sujet="${s}"]`);
  await p.waitForTimeout(2000);
  console.log(`${s} (2 s après changement) :`, await state());
  await p.screenshot({ path: `/workspace/depenses-etat/screenshots/design/boucle5/hero-${s}-390-2s.png`, clip: { x: 0, y: 0, width: 390, height: 420 } });
}
await b.close();
try { process.kill(-server.pid); } catch {}
