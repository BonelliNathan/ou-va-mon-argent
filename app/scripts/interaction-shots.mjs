// Captures d'interactions : survol (tooltip), zoom (clic), tap mobile, focus clavier.
// Usage : node scripts/interaction-shots.mjs <dossierSortie>
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { BASE_PATH } from '../site.config.mjs';
const out = process.argv[2] || '/tmp/inter';
fs.mkdirSync(out, { recursive: true });
const url = `http://127.0.0.1:4177${BASE_PATH.endsWith('/') ? BASE_PATH : BASE_PATH + '/'}`;
const server = spawn('npx', ['vite', 'preview', '--port', '4177', '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { stdio: 'ignore', detached: true });
for (let i = 0; i < 50; i++) { try { if ((await fetch(url)).ok) break; } catch { /* attente */ } await new Promise((r) => setTimeout(r, 200)); }
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const errors = [];
// Desktop
let p = await b.newPage({ viewport: { width: 1280, height: 900 } });
p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url, { waitUntil: 'networkidle' });
await p.waitForTimeout(1600);
const bars = p.locator('.ui-chart .recharts-bar-rectangle');
await bars.nth(1).scrollIntoViewIfNeeded();
await bars.nth(1).hover();
await p.waitForTimeout(400);
await p.screenshot({ path: `${out}/desktop-survol.png` });
await bars.nth(2).click(); // Ukraine
await p.waitForTimeout(1400);
await p.locator('.ui-card').first().screenshot({ path: `${out}/desktop-zoom-ukraine.png` });
await p.getByRole('button', { name: /Vue d’ensemble/ }).click();
await p.waitForTimeout(800);
await bars.nth(7).click(); // une région
await p.waitForTimeout(1400);
await p.locator('.ui-card').first().screenshot({ path: `${out}/desktop-zoom-region.png` });
// Focus clavier
await p.goto(url, { waitUntil: 'networkidle' });
await p.waitForTimeout(800);
for (let i = 0; i < 4; i++) await p.keyboard.press('Tab');
await p.waitForTimeout(250);
console.log('focus :', await p.evaluate(() => document.activeElement?.outerHTML.slice(0, 80)));
await p.screenshot({ path: `${out}/desktop-focus.png`, clip: { x: 0, y: 0, width: 1280, height: 160 } });
await p.close();
// Mobile tap
p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url, { waitUntil: 'networkidle' });
await p.waitForTimeout(1600);
const mb = p.locator('.ui-chart .recharts-bar-rectangle');
await mb.nth(0).scrollIntoViewIfNeeded();
await mb.nth(0).locator('path').first().tap({ force: true });
await p.waitForTimeout(500);
await p.screenshot({ path: `${out}/mobile-tap.png` });
await b.close();
process.kill(-server.pid);
console.log(errors.length ? 'Erreurs JS : ' + errors.join(' | ') : 'Aucune erreur JS');
