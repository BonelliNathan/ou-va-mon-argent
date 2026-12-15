import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import faq from '../data/faq-chiffres.json' with { type: 'json' };
import recap from '../data/recap.json' with { type: 'json' };
import tva from '../data/tva.json' with { type: 'json' };
import { dateFr, regrouperRecettesEtat, trimestre } from './guides.ts';

describe('pages guides : cohérence des données et des textes', () => {
  it('la TVA nette et ses parts viennent bien de l’état A : somme = recettes fiscales nettes de l’article 147', () => {
    assert.equal(tva.total_recettes_fiscales_nettes_meur, recap.etat_2026.recettes_fiscales_nettes_meur);
    const somme = tva.lignes.reduce((a, l) => a + l.meur, 0);
    assert.ok(Math.abs(somme - tva.total_recettes_fiscales_nettes_meur) < 1);
    const ligne = tva.lignes.find((l) => l.code === '16');
    assert.equal(ligne?.meur, tva.tva_meur);
    assert.ok(Math.abs((100 * tva.tva_meur) / tva.total_recettes_fiscales_nettes_meur - tva.tva_part_pct) < 0.01);
  });

  it('la phrase « autant que l’impôt sur le revenu » reste vraie : écart inférieur à un point', () => {
    assert.ok(Math.abs(tva.tva_part_pct - tva.ir_part_pct) < 1, `TVA ${tva.tva_part_pct} % contre IR ${tva.ir_part_pct} %`);
  });

  it('le regroupement utilise chaque ligne de l’état A une fois et ses parts font 100 %', () => {
    const groupes = regrouperRecettesEtat(tva.lignes);
    assert.ok(Math.abs(groupes.reduce((a, g) => a + g.pct, 0) - 100) < 0.1);
    assert.ok(Math.abs(groupes.reduce((a, g) => a + g.meur, 0) - tva.total_recettes_fiscales_nettes_meur) < 1);
    assert.throws(() => regrouperRecettesEtat(tva.lignes.slice(1)));
  });

  it('la TVA des prélèvements (Insee) est plus grande que la TVA nette de l’État, sinon le texte « une partie est reversée » serait faux', () => {
    assert.ok(faq.prelevements.tva_md * 1000 > tva.tva_meur);
  });

  it('formate les périodes et les dates', () => {
    assert.equal(trimestre('2026-Q2'), '2e\u00a0trimestre 2026');
    assert.equal(trimestre('2026-Q1'), '1er\u00a0trimestre 2026');
    assert.equal(dateFr('2026-12-04'), '4 décembre 2026');
  });
});
