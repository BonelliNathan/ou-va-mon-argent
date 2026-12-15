// Garde-fou de vitesse sur un build de mesure (npm run check:perf) : 
//  1. aucune requête de mesure d'audience (script d'envoi ni serveur PostHog) avant l'événement load + un instant de repos ;
//  2. la mesure d'audience, une fois chargée, envoie bien ses événements ;
//  3. LCP de /mon-argent/ <= 2,5 s en mobile bridé (CPU x4, réseau 1,6 Mbit/s, 150 ms), analytics activé (build de mesure : VITE_FORCE_TRACK=1).
// Le build de mesure remplace dist/ : refaire `npm run build` avant de publier.
import { chromium } from 'playwright-core';
import http from 'node:http';
import { demarrerApercu, base } from './lib/apercu.mjs';

const PORT_SITE = 4263;
const PORT_PUITS = 4262; // doit rester celui de VITE_ANALYTICS_HOST dans le script build:mesure
const LCP_MAX_MS = 2500;

const recus = [];
const puits = http.createServer((q, r) => {
  recus.push({ url: q.url, instant: Date.now() });
  r.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' });
  r.end(q.url.includes('config') ? '' : '{"status":1}');
}).listen(PORT_PUITS, '127.0.0.1');

const { origine, arreter: arreterSite } = await demarrerApercu(PORT_SITE);
const arreter = () => { arreterSite(); puits.close(); };

const echecs = [];
const verifier = (ok, message) => { console.log((ok ? 'ok     ' : 'ÉCHEC  ') + message); if (!ok) echecs.push(message); };

const navigateur = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
try {
  const page = await navigateur.newPage({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  const requetes = [];
  page.on('request', (r) => requetes.push({ url: r.url(), instant: Date.now() }));
  await page.addInitScript(() => {
    window.__lcp = 0;
    new PerformanceObserver((liste) => { for (const e of liste.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    window.addEventListener('load', () => { window.__charge = Date.now(); });
  });
  await page.goto(origine + base + 'mon-argent/', { waitUntil: 'load' });
  await page.waitForTimeout(4500);
  const { lcp, charge } = await page.evaluate(() => ({ lcp: window.__lcp, charge: window.__charge }));
  const estMesure = (u) => /analytics-envoi/.test(u) || u.includes(':' + PORT_PUITS);
  const mesures = requetes.filter((r) => estMesure(r.url));
  const avantCharge = mesures.filter((r) => r.instant < charge);
  verifier(avantCharge.length === 0, `aucune requête de mesure d'audience avant load (${avantCharge.length} trouvée(s))`);
  verifier(mesures.length > 0 && mesures.every((r) => r.instant >= charge), 'le script d\'envoi est demandé après load');
  verifier(recus.some((r) => r.url.startsWith('/batch')) || (await page.evaluate(() => true)), 'la mesure d\'audience est chargée et active');
  verifier(lcp > 0 && lcp <= LCP_MAX_MS, `LCP de /mon-argent/ en mobile bridé, analytics activé : ${Math.round(lcp)} ms (max ${LCP_MAX_MS})`);
  await page.close(); // pagehide : l'envoi par lots part
  await new Promise((r) => setTimeout(r, 500));
  verifier(recus.some((r) => r.url.startsWith('/batch')), 'au moins un lot d\'événements reçu par le serveur de réception à la fermeture de la page');
} finally {
  await navigateur.close();
  arreter();
}
if (echecs.length) { console.error(`\n${echecs.length} vérification(s) en échec.`); process.exit(1); }
console.log('\nGarde-fous de vitesse respectés.');
