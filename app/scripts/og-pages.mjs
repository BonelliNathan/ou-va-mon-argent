// Images Open Graph (1200 × 630) par page à ticket : le ticket de la page, dessiné par le panneau « Partager »
// (format carré), à droite ; le titre de la page à gauche. Écrit public/og/<page>.png.
// usage : npm run build && node scripts/og-pages.mjs && npm run build
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve(import.meta.dirname, '../public/og');
fs.mkdirSync(outDir, { recursive: true });
const port = 4246;
const srv = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { cwd: path.resolve(import.meta.dirname, '..'), stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-srv.pid); } catch { /* déjà arrêté */ } };
const LOCAL = `http://127.0.0.1:${port}/ou-va-mon-argent/`;
for (let i = 0; i < 60; i++) { try { await fetch(LOCAL); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }
const B = 'https://bonellinathan.github.io/ou-va-mon-argent/';

// mon-argent : exemple calculé par le simulateur (SMIC net à temps plein, seul, locataire, sans voiture ni tabac).
const PAGES = [
  { id: 'mon-argent', url: 'mon-argent/?sit=seul&enf=0&rev=1502&net=1&cou=~&log=locataire&voi=non&tab=0', note: 'Exemple : SMIC à temps plein, seul, locataire. Calcule le tien en 2 minutes.' },
  { id: 'aide', url: 'aide/' }, { id: 'europe', url: 'europe/' }, { id: 'marches', url: 'marches/' }, { id: 'prix', url: 'prix/' },
];
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
try {
  for (const pg of PAGES) {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' });
    await p.route(B + '**', async (route) => {
      const r = await fetch(LOCAL + route.request().url().slice(B.length).split('?')[0]);
      route.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
    });
    await p.goto(B + pg.url, { waitUntil: 'networkidle' });
    await p.waitForTimeout(500);
    await p.click('.ui-hero__metrics .ui-partage__btn');
    await p.waitForSelector('dialog.pt[open] .pt__apercu img');
    await p.waitForTimeout(200);
    const b64 = await p.evaluate(async (note) => {
      const img = document.querySelector('.pt__apercu img');
      await img.decode();
      const css = getComputedStyle(document.documentElement);
      const c = document.createElement('canvas'); c.width = 1200; c.height = 630;
      const x = c.getContext('2d');
      x.fillStyle = css.getPropertyValue('--c-paper').trim(); x.fillRect(0, 0, 1200, 630);
      x.drawImage(img, 1200 - 630, 0, 630, 630);
      // Titre de la page (h1), en colonne de 500 px, retour à la ligne au mot.
      const titre = document.querySelector('main h1').textContent.replace(/\s+/g, ' ').trim().replace(/ ([?!:;])/g, '\u00a0$1');
      x.fillStyle = css.getPropertyValue('--c-ink').trim();
      let px = 60, lignes;
      const couper = () => {
        x.font = `700 ${px}px "Archivo Narrow"`;
        const mots = titre.split(' '); const out = []; let l = '';
        for (const m of mots) { const t = l ? l + ' ' + m : m; if (x.measureText(t).width > 500 && l) { out.push(l); l = m; } else l = t; }
        out.push(l); return out;
      };
      do { lignes = couper(); px -= 2; } while (lignes.length * px * 1.08 > (note ? 330 : 420) && px > 34);
      px += 2;
      let y = (note ? 190 : 230) - (lignes.length * px * 1.08) / 2 + px;
      for (const l of lignes) { x.fillText(l, 56, y); y += px * 1.08; }
      if (note) {
        x.fillStyle = css.getPropertyValue('--c-ink-2').trim(); x.font = '400 26px "Atkinson Hyperlegible Next Variable"';
        const mots = note.split(' '); let l = ''; y += 24;
        for (const m of mots) { const t = l ? l + ' ' + m : m; if (x.measureText(t).width > 500 && l) { x.fillText(l, 56, y); y += 36; l = m; } else l = t; }
        x.fillText(l, 56, y);
      }
      x.fillStyle = css.getPropertyValue('--c-accent').trim(); x.fillRect(56, 560, 64, 6);
      x.fillStyle = css.getPropertyValue('--c-muted').trim(); x.font = '700 22px "Courier Prime"';
      x.fillText('Chiffres officiels, sourcés', 56, 600);
      return c.toDataURL('image/png').split(',')[1];
    }, pg.note ?? null);
    fs.writeFileSync(path.join(outDir, `${pg.id}.png`), Buffer.from(b64, 'base64'));
    await p.close();
  }
} finally { await b.close(); stop(); }
console.log('public/og/ :', PAGES.map((p) => p.id + '.png').join(', '));
