// Génère les icônes du site (favicon.ico, PNG, apple-touch-icon) depuis public/favicon.svg.
// Usage : node scripts/icones.mjs — à relancer seulement si favicon.svg change.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const PUBLIC = new URL('../public/', import.meta.url);
const SVG = readFileSync(new URL('favicon.svg', PUBLIC), 'utf8');
const FOND_PAPIER = '#fbfaf8';

/** Rend le SVG en PNG carré ; `fond` et `marge` servent à l'icône Apple, qui refuse la transparence. */
async function rendrePng(page, taille, { fond = 'transparent', marge = 0 } = {}) {
  const interieur = taille - 2 * marge;
  await page.setViewportSize({ width: taille, height: taille });
  await page.setContent(`<body style="margin:0;background:${fond}">
    <div style="padding:${marge}px;width:${interieur}px;height:${interieur}px">${SVG.replace('<svg ', `<svg width="${interieur}" height="${interieur}" `)}</div></body>`);
  return page.screenshot({ omitBackground: fond === 'transparent' });
}

/** Assemble un .ico qui embarque des PNG (format accepté par tous les navigateurs actuels). */
function assemblerIco(pngs) {
  const entete = Buffer.alloc(6);
  entete.writeUInt16LE(1, 2);
  entete.writeUInt16LE(pngs.length, 4);
  let decalage = 6 + 16 * pngs.length;
  const repertoire = pngs.map(({ taille, png }) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(taille % 256, 0);
    e.writeUInt8(taille % 256, 1);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(png.length, 8);
    e.writeUInt32LE(decalage, 12);
    decalage += png.length;
    return e;
  });
  return Buffer.concat([entete, ...repertoire, ...pngs.map((p) => p.png)]);
}

const navigateur = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const page = await navigateur.newPage();
const pourIco = [];
for (const taille of [16, 32, 48]) pourIco.push({ taille, png: await rendrePng(page, taille) });
writeFileSync(new URL('favicon.ico', PUBLIC), assemblerIco(pourIco));
writeFileSync(new URL('favicon-48.png', PUBLIC), pourIco[2].png);
writeFileSync(new URL('favicon-192.png', PUBLIC), await rendrePng(page, 192));
writeFileSync(new URL('apple-touch-icon.png', PUBLIC), await rendrePng(page, 180, { fond: FOND_PAPIER, marge: 18 }));
await navigateur.close();
console.log('Icônes écrites dans public/');
