import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { BASE_PATH } from '../site.config.mjs';
const out = process.argv[2];
const port = 4248;
const srv = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { cwd: '.', stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-srv.pid); } catch {} };
const B = `http://127.0.0.1:${port}${BASE_PATH}aide/`;
for (let i = 0; i < 60; i++) { try { await fetch(B); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
try {
  for (const w of [390, 1280]) for (const theme of ['light', 'dark']) {
    const p = await b.newPage({ viewport: { width: w, height: w < 600 ? 844 : 900 }, colorScheme: theme, reducedMotion: 'reduce' });
    await p.goto(B, { waitUntil: 'networkidle' }); await p.waitForTimeout(700);
    await p.screenshot({ path: `${out}/page-aide-${w}-${theme}.png`, fullPage: false });
    await p.locator('.ui-hero__metrics').screenshot({ path: `${out}/ticket-aide-${w}-${theme}.png` });
    await p.close();
  }
} finally { await b.close(); stop(); }
