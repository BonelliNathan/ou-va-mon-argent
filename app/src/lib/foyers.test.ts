import { test } from 'node:test';
import assert from 'node:assert/strict';
import { partFoyersDepasses, type DecilesIr } from './foyers.ts';
import deciles from '../data/deciles-ir.json' with { type: 'json' };

const d = deciles as DecilesIr;
const moyenne = (n: number) => d.dixiemes[n - 1].ir_net_moyen;

test('dix dixièmes, revenus de l’année annoncée', () => {
  assert.equal(d.dixiemes.length, 10);
  assert.equal(typeof d.meta.annee_revenus, 'number');
});

test('un impôt juste au-dessus de la moyenne du 8e dixième dépasse 80 % des foyers', () => {
  assert.equal(partFoyersDepasses(moyenne(8) + 1, d), 80);
  assert.equal(partFoyersDepasses(moyenne(8), d), 70);
});

test('au-delà de la moyenne du dernier dixième : 100 %, jamais plus', () => {
  assert.equal(partFoyersDepasses(moyenne(10) * 10, d), 100);
});

test('impôt nul ou négatif : pas de phrase', () => {
  assert.equal(partFoyersDepasses(0, d), null);
  assert.equal(partFoyersDepasses(-50, d), null);
});

test('le résultat est toujours un multiple de 10', () => {
  for (const i of [1, 300, 900, 2000, 5000, 20000]) {
    const p = partFoyersDepasses(i, d);
    assert.ok(p === null || p % 10 === 0, `${i} → ${p}`);
  }
});
