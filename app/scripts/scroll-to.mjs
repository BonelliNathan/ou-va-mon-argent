// Capture après avoir fait défiler jusqu'à un sélecteur. Usage : node scripts/scroll-to.mjs <sortie> <largeur> <sujet> <mode> <sélecteur>
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { BASE_PATH } from '../site.config.mjs';
const [out, w, sujet, mode, sel] = process.argv.slice(2);
const url = `http://127.0.0.1:4174${BASE_PATH.endsWith('/') ? BASE_PATH : BASE_PATH + '/'}`;
const server = spawn('npx', ['vite', 'preview', '--port', '4174', '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { stdio: 'ignore', detached: true });
for (let i = 0; i < 150; i++) { try { if ((await fetch(url)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 200)); }
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: Number(w), height: 844 }, hasTouch: true, isMobile: Number(w) < 768, reducedMotion: 'reduce' });
await p.goto(url, { waitUntil: 'networkidle' });
await p.click(`[data-sujet="${sujet}"]`);
await p.click(`[data-mode-btn="${mode}"]`);
await p.waitForTimeout(600);
await p.locator(sel).first().evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 150));
await p.waitForTimeout(400);
await p.screenshot({ path: out });
await b.close();
try { process.kill(-server.pid); } catch {}
