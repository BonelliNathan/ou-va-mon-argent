// Capture d'écran après défilement (vérifie en-tête et sommaire collants).
// Usage : node scripts/scroll-shot.mjs <url> <sortie.png> <largeur> <sujet> <mode> <scrollY>
import { chromium } from 'playwright-core';
const [url, out, w, sujet, mode, y] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: Number(w), height: 800 }, reducedMotion: 'reduce' });
await p.goto(url, { waitUntil: 'networkidle' });
await p.click(`[data-sujet="${sujet}"]`);
await p.click(`[data-mode-btn="${mode}"]`);
await p.waitForTimeout(400);
await p.evaluate((yy) => window.scrollTo(0, yy), Number(y));
await p.waitForTimeout(600);
await p.screenshot({ path: out });
await b.close();
