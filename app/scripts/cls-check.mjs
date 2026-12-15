// Garde-fou de décalage de mise en page (CLS) quand les polices arrivent tard : npm run check:cls.
// Les fichiers .woff2 sont retardés de 1,5 s ; le CLS de chaque page doit rester sous 0,05, sur ordinateur (1350×940) et sur mobile (360 px).
// Cause probable (PageSpeed, 14 déc. 2026, CLS 0,777 sur <main>, polices Archivo Narrow 600 et Courier Prime) : ces polices étaient en
// font-display: swap ; au swap, le texte change de forme. Non reproduit en local (réseau trop rapide) : le correctif supprime la classe
// de défaut (toutes les polices en optional : jamais de swap) et ce test le garde.
import { chromium } from 'playwright-core';
import { demarrerApercu, base } from './lib/apercu.mjs';

const PORT = 4264;
const SEUIL = 0.05;
const RETARD_POLICES_MS = 1500;
const POLICES_PRECHARGEES = /archivo-narrow-latin-700-normal|atkinson-hyperlegible-next-latin-wght-normal/;
const PAGES = (process.env.PAGES ?? '/,mon-argent/,ticket-de-la-france/').split(',').map((p) => p.replace(/^\//, ''));
const ECRANS = [{ nom: 'ordinateur', largeur: 1350, hauteur: 940 }, { nom: 'mobile', largeur: 360, hauteur: 740 }];

const { origine, arreter } = await demarrerApercu(PORT);
const navigateur = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let echecs = 0;
try {
  for (const ecran of ECRANS) {
    for (const chemin of PAGES) {
      const contexte = await navigateur.newContext({ viewport: { width: ecran.largeur, height: ecran.hauteur } });
      await contexte.route('**/*.woff2', async (route) => {
        // Les 2 polices préchargées arrivent tout de suite ; les autres (non préchargées) arrivent en retard, comme sur un réseau lent.
        if (!POLICES_PRECHARGEES.test(route.request().url())) await new Promise((r) => setTimeout(r, RETARD_POLICES_MS));
        await route.continue();
      });
      const page = await contexte.newPage();
      await page.addInitScript(() => {
        window.__cls = 0; window.__sources = [];
        new PerformanceObserver((liste) => {
          for (const e of liste.getEntries()) {
            if (e.hadRecentInput) continue;
            window.__cls += e.value;
            for (const s of e.sources ?? []) window.__sources.push((s.node?.nodeName ?? '?') + '#' + (s.node?.id ?? '') + '.' + (s.node?.className ?? '') + ' ' + e.value.toFixed(3));
          }
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto(origine + base + chemin, { waitUntil: 'load' });
      await page.waitForTimeout(RETARD_POLICES_MS + 2500);
      const { cls, sources } = await page.evaluate(() => ({ cls: window.__cls, sources: window.__sources }));
      const ok = cls < SEUIL;
      if (!ok) echecs++;
      console.log(`${ok ? 'ok    ' : 'ÉCHEC '} ${ecran.nom.padEnd(10)} /${chemin.padEnd(24)} CLS ${cls.toFixed(4)} (max ${SEUIL})`);
      if (!ok) for (const s of sources.slice(0, 6)) console.log('         ' + s);
      await contexte.close();
    }
  }
} finally {
  await navigateur.close();
  arreter();
}
if (echecs) { console.error(`\n${echecs} page(s) au-dessus du seuil.`); process.exit(1); }
console.log('\nCLS sous le seuil partout.');
