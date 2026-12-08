import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import data from '../data/niches.json' with { type: 'json' };

describe('niches.json (Budget vert PLF 2026)', () => {
  it('le top des niches les plus coûteuses ne contient pas deux fois le même dispositif', () => {
    const codes = data.top.map((n) => n.code);
    assert.equal(new Set(codes).size, codes.length, `codes en double : ${codes.join(', ')}`);
  });

  it('le top est classé par coût décroissant et contient la déduction des réparations (130201, 1,99 Md€)', () => {
    const montants = data.top.map((n) => n.m2026);
    assert.deepEqual(montants, [...montants].sort((a, b) => b - a));
    const reparations = data.top.find((n) => n.code === '130201');
    assert.ok(reparations, '130201 absent du top');
    assert.equal(reparations.m2026, 1990);
    assert.equal(reparations.libelle, "Déduction des dépenses de réparations et d'amélioration");
  });
  it('le décompte des dispositifs compte les codes distincts : 322 chiffrés sur 457 listés', () => {
    assert.equal(data.n_chiffrees, 322);
    assert.equal(data.n_lignes, 457);
  });
});
