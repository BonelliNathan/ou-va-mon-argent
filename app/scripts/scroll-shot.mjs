// Capture d'écran après défilement (en-tête et sommaire collants).
// Usage : node scripts/scroll-shot.mjs <sortie.png> <largeur> <sujet> <mode> <scrollY>
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { BASE_PATH } from '../site.config.mjs';
const [out, w, sujet, mode, y] = process.argv.slice(2);
const url = `http://127.0.0.1:4174${BASE_PATH.endsWith('/') ? BASE_PATH : BASE_PATH + '/'}`;
const server = spawn('npx', ['vite', 'preview', '--port', '4174', '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { stdio: 'ignore', detached: true });
for (let i = 0; i < 150; i++) { try { if ((await fetch(url)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 200)); }
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: Number(w), height: 844 }, reducedMotion: 'reduce' });
await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
await p.click(`[data-sujet="${sujet}"]`);
await p.click(`[data-mode-btn="${mode}"]`);
await p.waitForTimeout(400);
await p.mouse.wheel(0, Number(y));
await p.waitForTimeout(900);
await p.screenshot({ path: out });
console.log(await p.evaluate(() => { const h = document.querySelector('.ui-header').getBoundingClientRect(); const t = document.querySelector('.ui-toc-bar')?.getBoundingClientRect(); return `header ${Math.round(h.top)}→${Math.round(h.bottom)} ; sommaire ${t ? Math.round(t.top) + '→' + Math.round(t.bottom) : 'n/a'} ; --header-h=${getComputedStyle(document.documentElement).getPropertyValue('--header-h')}`; }));
await b.close(); try { process.kill(-server.pid); } catch {}
