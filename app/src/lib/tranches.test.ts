import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PALIER_IMPOT, PALIERS_IMPOT_MAX, SEUILS_REVENU, TRANCHE_INCONNUE, trancheImpot, trancheRevenu } from './tranches.ts';

test('tranche de revenu : bornes', () => {
  const [a, b, c, d] = SEUILS_REVENU;
  assert.equal(trancheRevenu(0), `<${a}`);
  assert.equal(trancheRevenu(a - 0.01), `<${a}`);
  assert.equal(trancheRevenu(a), `${a}-${b}`);
  assert.equal(trancheRevenu(b), `${a}-${b}`);
  assert.equal(trancheRevenu(b + 0.01), `${b}-${c}`);
  assert.equal(trancheRevenu(c), `${b}-${c}`);
  assert.equal(trancheRevenu(d), `${c}-${d}`);
  assert.equal(trancheRevenu(d + 0.01), `>${d}`);
  assert.equal(trancheRevenu(1e6), `>${d}`);
});

test('tranche de revenu : cinq tranches, valeur absente ou invalide = inconnu', () => {
  assert.equal(SEUILS_REVENU.length + 1, 5);
  for (const v of [null, undefined, NaN, Infinity, -1]) assert.equal(trancheRevenu(v), TRANCHE_INCONNUE);
});

test('tranche d’impôt : paliers de PALIER_IMPOT par an', () => {
  const p = PALIER_IMPOT;
  assert.equal(trancheImpot(0), `0-${p}`);
  assert.equal(trancheImpot(p), `0-${p}`);
  assert.equal(trancheImpot(p + 1), `${p}-${2 * p}`);
  assert.equal(trancheImpot(2 * p), `${p}-${2 * p}`);
  assert.equal(trancheImpot(2 * p + 0.5), `${2 * p}-${3 * p}`);
});

test('tranche d’impôt : dernière tranche ouverte, valeur invalide = inconnu', () => {
  const haut = PALIERS_IMPOT_MAX * PALIER_IMPOT;
  assert.equal(trancheImpot(haut), `${haut - PALIER_IMPOT}-${haut}`);
  assert.equal(trancheImpot(haut + 1), `>${haut}`);
  assert.equal(trancheImpot(50 * haut), `>${haut}`);
  for (const v of [null, undefined, NaN, -5]) assert.equal(trancheImpot(v), TRANCHE_INCONNUE);
});
