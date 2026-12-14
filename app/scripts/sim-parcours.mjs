// Captures du parcours du simulateur complet (mode simple de bout en bout, puis un profil détaillé),
// en 390 et 1280 px, clair et sombre. usage : node scripts/sim-parcours.mjs [dossier]  (après npm run build)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { BASE_PATH } from '../site.config.mjs';

const out = process.argv[2] || '../screenshots/b10';
fs.mkdirSync(out, { recursive: true });
const port = 4243;
const app = new URL('..', import.meta.url).pathname;
const srv = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { cwd: app, stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-srv.pid); } catch { /* déjà arrêté */ } };
const B = `http://127.0.0.1:${port}${BASE_PATH}`;
for (let i = 0; i < 60; i++) { try { await fetch(B); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }

const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const erreurs = [];
try {
  for (const w of [390, 1280]) for (const theme of ['light', 'dark']) {
    const p = await b.newPage({ viewport: { width: w, height: w < 600 ? 844 : 900 }, colorScheme: theme, reducedMotion: 'reduce' });
    p.on('pageerror', (e) => erreurs.push(String(e)));
    const shot = async (nom, full = false) => { await p.waitForTimeout(250); await p.screenshot({ path: `${out}/${nom}-${w}-${theme}.png`, fullPage: full }); };
    const suivant = () => p.click('[data-sim-suivant]');
    await p.goto(B + 'mon-argent/', { waitUntil: 'networkidle' });
    await p.waitForTimeout(800);
    await shot('s0-accueil');
    await p.click('[data-sim-situation="couple"]'); await p.click('[data-sim-enfants="2"]');
    await shot('s1-foyer'); await suivant();
    await p.fill('[data-sim-revenu]', '2400'); await p.fill('[data-sim-revenu2]', '2000');
    await shot('s2-revenu'); await suivant();
    await p.click('[data-sim-courses="600"]'); await suivant();
    await p.click('[data-sim-logement="locataire"]'); await shot('s4-logement'); await suivant();
    await p.click('[data-sim-voiture="oui"]'); await suivant();
    await p.click('[data-sim-tabac="0"]'); await suivant();
    await shot('s7-fin');
    await shot('s7-fin-page', true);
    // Profil détaillé : micro-entrepreneur, propriétaire, placements ; des « Je ne sais pas ».
    await p.goto(B + 'mon-argent/detaille/', { waitUntil: 'networkidle' });
    await p.waitForTimeout(600);
    await p.click('[data-sim-statut="ae"]'); await suivant();
    await p.selectOption('#sim-act', 'bnc'); await p.fill('[data-sim-ca]', '40000'); await shot('d2-revenu'); await suivant();
    await p.click('[data-sim-situation="seul"]'); await suivant();
    await p.click('[data-sim-nsp]');
    await p.click('[data-sim-logement="proprietaire"]'); await suivant();
    await p.click('[data-sim-nsp]');
    await p.click('[data-sim-voiture="oui"]'); await suivant();
    await p.click('[data-sim-tabac="1"]'); await suivant();
    await shot('d9-placements'); await suivant();
    await p.click('[data-sim-nsp]');
    await p.click('[data-sim-nsp]');
    await shot('d-fin');
    await shot('d-fin-page', true);
    await p.close();
  }
} finally { await b.close(); stop(); }
if (erreurs.length) { console.log('Erreurs JS :', erreurs); process.exit(1); }
console.log('captures dans', out);
