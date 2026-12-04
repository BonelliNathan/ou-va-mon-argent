// Génère public/og-image.png (image de partage 1200 × 630) depuis scripts/og-image.html.
import { chromium } from 'playwright-core';
import path from 'node:path';
const dir = import.meta.dirname;
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await p.goto('file://' + path.join(dir, 'og-image.html'));
await p.waitForTimeout(500);
await p.screenshot({ path: path.join(dir, '../public/og-image.png') });
await b.close();
console.log('public/og-image.png écrit');
