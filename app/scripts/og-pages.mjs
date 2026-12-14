// Images Open Graph (1200 × 630) par page :
// - pour les pages avec bouton « Partager » (ticket carré), capture le ticket à droite et le titre à gauche ;
// - pour les autres pages éditoriales, dessine un ticket de caisse à droite depuis les JSON générés (zéro chiffre en dur).
// usage : npm run build && node scripts/og-pages.mjs [--only=id1,id2] && npm run build
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import deputes from '../src/data/deputes.json' with { type: 'json' };
import eurodeputes from '../src/data/eurodeputes.json' with { type: 'json' };
import niches from '../src/data/niches.json' with { type: 'json' };
import prelevements from '../src/data/prelevements.json' with { type: 'json' };
import recap from '../src/data/recap.json' with { type: 'json' };
import retraites from '../src/data/retraites.json' with { type: 'json' };
import { BASE_PATH, SITE_URL } from '../site.config.mjs';

const fmtNum = (n, dec = 1) => Number(n).toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
const fmtInt = (n) => Math.round(Number(n)).toLocaleString('fr-FR');
const anneeNiches = niches.meta.annee.match(/\d{4}/)?.[0] ?? '';

const outDir = path.resolve(import.meta.dirname, '../public/og');
fs.mkdirSync(outDir, { recursive: true });
const port = 4246;
const srv = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], { cwd: path.resolve(import.meta.dirname, '..'), stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-srv.pid); } catch { /* déjà arrêté */ } };
const LOCAL = `http://127.0.0.1:${port}${BASE_PATH}`;
for (let i = 0; i < 60; i++) { try { await fetch(LOCAL); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }
const B = SITE_URL + '/';

// mon-argent : exemple calculé par le simulateur (SMIC net à temps plein, seul, locataire, sans voiture ni tabac).
const ALL_PAGES = [
  { id: 'mon-argent', url: 'mon-argent/?sit=seul&enf=0&rev=1502&net=1&cou=~&log=locataire&voi=non&tab=0', note: 'Exemple : SMIC à temps plein, seul, locataire. Calcule le tien en 2 minutes.' },
  { id: 'aide', url: 'aide/' },
  { id: 'europe', url: 'europe/' },
  { id: 'marches', url: 'marches/' },
  { id: 'prix', url: 'prix/' },
  {
    id: 'ticket-de-la-france', url: 'ticket-de-la-france/',
    ticket: {
      kicker: 'TICKET DE LA FRANCE',
      lignes: [
        ['Prélèvements obligatoires', `${fmtNum(prelevements.total_md_arrondi, 1)} Md€`],
        ['Poids dans le PIB', `${fmtNum(prelevements.pct_pib_arrondi, 1)} %`],
        ['Dette publique (Maastricht)', `${fmtNum(recap.dette.md, 1)} Md€`],
        ['Dette en % du PIB', `${fmtNum(recap.dette.pct_pib, 1)} %`],
      ],
      source: `Sources : Insee (${prelevements.annee}), Eurostat, LFI`,
    },
  },
  {
    id: 'retraites', url: 'retraites/',
    ticket: {
      kicker: `RETRAITES · ${retraites.poids.annee}`,
      lignes: [
        ['Dépenses totales', `${fmtNum(retraites.poids.depenses_md, 1)} Md€`],
        ['Part du PIB', `${fmtNum(retraites.poids.pct_pib, 1)} %`],
        ['Lectures du solde', '3 conventions'],
        ['Comparaison et outil', 'OCDE + simulateur'],
      ],
      source: 'Sources : COR, Cour des comptes, OCDE',
    },
  },
  {
    id: 'deputes', url: 'deputes/',
    ticket: {
      kicker: 'ASSEMBLÉE NATIONALE',
      lignes: [
        ['Députés en fonction', `${fmtInt(deputes.meta.nb_deputes)} / ${fmtInt(deputes.meta.sieges)}`],
        ['Indemnité brute / mois', `${fmtNum(deputes.remuneration.brut_mensuel, 2)} €`],
        ['Indemnité nette / mois', `${fmtNum(deputes.remuneration.net_mensuel, 2)} €`],
        ['Scrutins analysés', fmtInt(deputes.meta.scrutins.total)],
      ],
      source: 'Source : Assemblée nationale (open data)',
    },
  },
  {
    id: 'eurodeputes', url: 'eurodeputes/',
    ticket: {
      kicker: 'PARLEMENT EUROPÉEN',
      lignes: [
        ['Élus français en fonction', `${fmtInt(eurodeputes.meta.en_fonction)} / ${fmtInt(eurodeputes.meta.sieges)}`],
        ['Salaire brut / mois', `${fmtNum(eurodeputes.remuneration.brut_mensuel, 2)} €`],
        ['Salaire net / mois', `${fmtNum(eurodeputes.remuneration.net_mensuel, 2)} €`],
        ['Groupes politiques', fmtInt(eurodeputes.groupes.length)],
      ],
      source: 'Sources : Parlement européen, HATVP',
    },
  },
  {
    id: 'niches-fiscales', url: 'niches-fiscales/',
    ticket: {
      kicker: `NICHES FISCALES · ${anneeNiches}`,
      lignes: [
        ['Coût total prévu', `${fmtNum(niches.total_meur / 1000, 1)} Md€`],
        ['Dispositifs recensés', fmtInt(niches.n_lignes)],
        ['Niches chiffrées', fmtInt(niches.n_chiffrees)],
        ['Part des 12 premières', `${fmtInt(niches.part_des_12_premieres_pct)} %`],
      ],
      source: `Source : PLF ${anneeNiches} (Budget vert)`,
    },
  },
];

const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const onlySet = onlyArg ? new Set(onlyArg.slice('--only='.length).split(',')) : null;
const PAGES = onlySet ? ALL_PAGES.filter((p) => onlySet.has(p.id)) : ALL_PAGES;

const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
try {
  for (const pg of PAGES) {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' });
    await p.route(B + '**', async (route) => {
      const r = await fetch(LOCAL + route.request().url().slice(B.length).split('?')[0]);
      route.fulfill({ status: r.status, headers: Object.fromEntries(r.headers), body: Buffer.from(await r.arrayBuffer()) });
    });
    await p.goto(B + pg.url, { waitUntil: 'networkidle' });
    await p.waitForTimeout(400);

    let b64;
    if (pg.ticket) {
      b64 = await p.evaluate(async (ticket) => {
        await document.fonts.ready;
        const css = getComputedStyle(document.documentElement);
        const paper = css.getPropertyValue('--c-paper').trim() || '#f3f2ee';
        const ink = css.getPropertyValue('--c-ink').trim() || '#141413';
        const ink2 = css.getPropertyValue('--c-ink-2').trim() || '#3d3c39';
        const muted = css.getPropertyValue('--c-muted').trim() || '#5c5b57';
        const accent = css.getPropertyValue('--c-accent').trim() || '#9c2c1c';
        const line = css.getPropertyValue('--c-line').trim() || '#d5d2c8';

        const c = document.createElement('canvas'); c.width = 1200; c.height = 630;
        const x = c.getContext('2d');
        x.fillStyle = paper; x.fillRect(0, 0, 1200, 630);

        // Colonne gauche : titre h1 + signature
        const titre = document.querySelector('main h1').textContent.replace(/\s+/g, ' ').trim().replace(/ ([?!:;])/g, '\u00a0$1');
        x.fillStyle = ink;
        let px = 58, lignes;
        const couper = () => {
          x.font = `700 ${px}px "Archivo Narrow", sans-serif`;
          const mots = titre.split(' '); const out = []; let l = '';
          for (const m of mots) { const t = l ? l + ' ' + m : m; if (x.measureText(t).width > 470 && l) { out.push(l); l = m; } else l = t; }
          out.push(l); return out;
        };
        do { lignes = couper(); px -= 2; } while (lignes.length * px * 1.1 > 340 && px > 32);
        px += 2;
        let y = 240 - (lignes.length * px * 1.1) / 2 + px;
        for (const l of lignes) { x.fillText(l, 56, y); y += px * 1.1; }

        x.fillStyle = accent; x.fillRect(56, 540, 64, 6);
        x.fillStyle = muted; x.font = '700 22px "Courier Prime", monospace';
        x.fillText('Où va mon argent · chiffres sourcés', 56, 586);

        // Colonne droite : carte ticket de caisse (564 × 542)
        const rx = 588, ry = 44, rw = 556, rh = 542;
        x.fillStyle = '#ffffff';
        x.strokeStyle = line; x.lineWidth = 2;
        x.fillRect(rx, ry, rw, rh);
        x.strokeRect(rx, ry, rw, rh);

        // Bandeau haut du ticket
        x.fillStyle = accent;
        x.fillRect(rx, ry, rw, 8);
        x.fillStyle = muted;
        x.font = '700 20px "Courier Prime", monospace';
        x.fillText(ticket.kicker, rx + 32, ry + 56);

        // Trait pointillé
        x.strokeStyle = line; x.setLineDash([6, 6]); x.beginPath();
        x.moveTo(rx + 32, ry + 78); x.lineTo(rx + rw - 32, ry + 78); x.stroke();
        x.setLineDash([]);

        // Lignes clé-valeur du ticket
        let ly = ry + 148;
        for (const [label, val] of ticket.lignes) {
          x.fillStyle = ink2;
          x.font = '400 22px "Atkinson Hyperlegible Next Variable", sans-serif';
          x.fillText(label, rx + 32, ly);
          x.fillStyle = ink;
          x.font = '700 26px "Courier Prime", monospace';
          const vw = x.measureText(val).width;
          x.fillText(val, rx + rw - 32 - vw, ly);
          x.strokeStyle = '#eceae3'; x.lineWidth = 1; x.beginPath();
          x.moveTo(rx + 32, ly + 26); x.lineTo(rx + rw - 32, ly + 26); x.stroke();
          ly += 86;
        }

        // Source en pied de ticket
        x.fillStyle = muted;
        x.font = '400 18px "Courier Prime", monospace';
        x.fillText(ticket.source, rx + 32, ry + rh - 28);

        return c.toDataURL('image/png').split(',')[1];
      }, pg.ticket);
    } else {
      await p.click('.ui-hero__metrics .ui-partage__btn');
      await p.waitForSelector('dialog.pt[open] .pt__apercu img');
      await p.waitForTimeout(200);
      b64 = await p.evaluate(async (note) => {
        const img = document.querySelector('.pt__apercu img');
        await img.decode();
        const css = getComputedStyle(document.documentElement);
        const c = document.createElement('canvas'); c.width = 1200; c.height = 630;
        const x = c.getContext('2d');
        x.fillStyle = css.getPropertyValue('--c-paper').trim(); x.fillRect(0, 0, 1200, 630);
        x.drawImage(img, 1200 - 630, 0, 630, 630);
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
    }

    fs.writeFileSync(path.join(outDir, `${pg.id}.png`), Buffer.from(b64, 'base64'));
    await p.close();
  }
} finally { await b.close(); stop(); }
console.log('public/og/ :', PAGES.map((p) => p.id + '.png').join(', '));
