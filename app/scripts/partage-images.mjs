// Images de partage générées par le vrai panneau « Partager » (carré et story, clair et sombre) pour quelques
// profils et pages, + captures du panneau. usage : node scripts/partage-images.mjs [dossier]  (après npm run build)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { BASE_PATH, SITE_URL } from '../site.config.mjs';

const out = process.argv[2] || '../screenshots/b11';
fs.mkdirSync(out, { recursive: true });
const port = 4244;
const app = new URL('..', import.meta.url).pathname;
const srv = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { cwd: app, stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-srv.pid); } catch { /* déjà arrêté */ } };
const LOCAL = `http://127.0.0.1:${port}${BASE_PATH}`;
for (let i = 0; i < 60; i++) { try { await fetch(LOCAL); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }
// Pages ouvertes à leur adresse publique (servie par le build local) : l'image montre la vraie adresse du site.
const B = SITE_URL + '/';
const local = (ctx) => ctx.route(B + '**', async (route) => {
  const r = await fetch(LOCAL + route.request().url().slice(B.length).split('?')[0]);
  route.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
});

const CAS = {
  smic: 'mon-argent/?sit=seul&enf=0&rev=1502&net=1&cou=~&log=locataire&voi=non&tab=0',
  micro: 'mon-argent/detaille/?st=ae&act=bnc&ca=36000&vl=1&sit=seul&enf=0&cou=~&log=locataire&tf=~&rs=non&voi=oui&car=~&tab=0&pla=vu&ass=vu&aid=~',
  aide: 'aide/', europe: 'europe/', marches: 'marches/', prix: 'prix/',
};
const seuls = (process.env.CAS || 'smic,micro').split(',');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const erreurs = [];
try {
  for (const cas of seuls) for (const theme of ['light', 'dark']) {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 }, colorScheme: theme, reducedMotion: 'reduce' });
    await local(p);
    p.on('pageerror', (e) => erreurs.push(String(e)));
    await p.goto(B + CAS[cas], { waitUntil: 'networkidle' });
    await p.waitForTimeout(600);
    await p.click('.ui-hero__metrics .ui-partage__btn');
    await p.waitForSelector('dialog.pt[open] .pt__apercu img');
    for (const f of ['carre', 'story']) {
      await p.click(`dialog.pt button:has-text("${f === 'carre' ? 'Carré' : 'Story'}")`);
      await p.waitForFunction((f) => document.querySelector('.pt__apercu img')?.getAttribute('height') === (f === 'carre' ? '1080' : '1920'), f);
      await p.waitForTimeout(150);
      const b64 = await p.evaluate(async () => {
        const r = await fetch(document.querySelector('.pt__apercu img').src);
        const u = new Uint8Array(await r.arrayBuffer());
        let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s);
      });
      fs.writeFileSync(`${out}/${cas}-${f}-${theme}.png`, Buffer.from(b64, 'base64'));
      if (f === 'carre') await p.screenshot({ path: `${out}/panneau-${cas}-1280-${theme}.png` });
    }
    await p.close();
  }
  // Panneau en mobile
  for (const theme of ['light', 'dark']) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, colorScheme: theme, reducedMotion: 'reduce', hasTouch: true, isMobile: true });
    await local(p);
    await p.goto(B + CAS.smic, { waitUntil: 'networkidle' });
    await p.waitForTimeout(600);
    await p.click('.ui-hero__metrics .ui-partage__btn');
    await p.waitForSelector('dialog.pt[open] .pt__apercu img');
    await p.waitForTimeout(200);
    await p.screenshot({ path: `${out}/panneau-smic-390-${theme}.png` });
    await p.close();
  }
} finally { await b.close(); stop(); }
if (erreurs.length) { console.error(erreurs); process.exit(1); }
console.log('ok', out);
