import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import faq from '../data/faq-chiffres.json' with { type: 'json' };
import prelevements from '../data/prelevements.json' with { type: 'json' };
import recap from '../data/recap.json' with { type: 'json' };
import { MARQUEURS, remplirMarqueurs } from './faqChiffres.ts';

const MD = fs.readFileSync(path.resolve(import.meta.dirname, '../../content/questions-frequentes.md'), 'utf8');
const SECTIONS = MD.split(/\n(?=## )/).filter((s) => s.startsWith('## '));
const titre = (s: string) => s.split('\n')[0].replace(/^## /, '');

/** Réponses écrites avant les marqueurs : leurs chiffres sont encore dans le texte. À migrer, jamais à allonger. */
const A_MIGRER = [
  'Où va mon impôt sur le revenu ?',
  'Le simulateur donne-t-il mon impôt exact ?',
  'Pourquoi la TVA est-elle une estimation ?',
  'Combien la France donne-t-elle à l’étranger ?',
  'L’aide au développement quitte-t-elle vraiment la France ?',
  'Qu’est-ce qu’un marché public à offre unique ?',
];
const CHIFFRE = /\b(?:19|20)\d{2}\b|\d+(?:[ \u00a0\u202f.,]\d+)*\s?(?:Md€|M€|k€|€|%|milliards?)/g;
const sansMarqueurs = (s: string) => s.replace(/\{\{[^}]+\}\}/g, '').replace(/100[ \u00a0\u202f]€/g, '');

describe('réponses de la FAQ : chiffres issus des données', () => {
  it('chaque marqueur du texte existe', () => {
    const utilises = [...MD.matchAll(/\{\{([a-z_.0-9]+)\}\}/g)].map((m) => m[1]);
    assert.ok(utilises.length > 30);
    assert.deepEqual(utilises.filter((cle) => !(cle in MARQUEURS)), []);
    assert.ok(!remplirMarqueurs(MD).includes('{{'));
  });

  it('aucune valeur de marqueur n’est vide, undefined ou NaN', () => {
    const mauvaises = Object.entries(MARQUEURS).filter(([, v]) => !v || /undefined|NaN|null/.test(v)).map(([k]) => k);
    assert.deepEqual(mauvaises, []);
  });

  it('une réponse à marqueurs n’a aucun chiffre écrit en dur à côté', () => {
    const fautives = SECTIONS.filter((s) => s.includes('{{')).filter((s) => sansMarqueurs(s).match(CHIFFRE)).map(titre);
    assert.deepEqual(fautives, []);
  });

  it('seules les réponses à migrer portent des chiffres sans marqueur', () => {
    const nues = SECTIONS.filter((s) => !s.includes('{{') && sansMarqueurs(s).match(CHIFFRE)).map(titre);
    assert.deepEqual(nues, A_MIGRER);
  });

  it('les parts et montants recopient les données sources', () => {
    const tva = prelevements.par_poste.lignes.find((l) => l.code === 'tva');
    assert.equal(faq.prelevements.pct_tva, tva?.part_pct);
    assert.equal(faq.dette.md, recap.dette.md);
    assert.equal(faq.dette.par_habitant_eur, Math.round((recap.dette.md * 1e9) / faq.dette.population));
  });

  it('les parts en euros sur 100 € d’un même tableau font 100', () => {
    const po = faq.prelevements;
    const somme = [po.pct_securite_sociale, po.pct_etat, po.pct_collectivites, po.pct_autres].reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(somme - 100) < 0.05, String(somme));
    const arrondies = ['po.secu', 'po.etat', 'po.collectivites', 'po.autres'].map((k) => parseInt(MARQUEURS[k], 10));
    assert.equal(arrondies.reduce((a, b) => a + b, 0), 100);
  });
});
