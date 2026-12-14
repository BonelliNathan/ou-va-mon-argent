import { test } from 'node:test';
import assert from 'node:assert/strict';
import { noter, pireGroupeCls, valeurInp } from './analytics-vitals.ts';

test('notes : seuils publiés par web.dev (bon, à améliorer, mauvais)', () => {
  assert.equal(noter('LCP', 2500), 'good');
  assert.equal(noter('LCP', 2501), 'needs-improvement');
  assert.equal(noter('LCP', 4001), 'poor');
  assert.equal(noter('CLS', 0.1), 'good');
  assert.equal(noter('CLS', 0.26), 'poor');
  assert.equal(noter('INP', 200), 'good');
  assert.equal(noter('FCP', 3001), 'poor');
});

test('CLS : le pire groupe de décalages, groupes séparés de plus d’une seconde', () => {
  assert.equal(pireGroupeCls([]), 0);
  const decalages = [{ startTime: 100, value: 0.05 }, { startTime: 600, value: 0.04 }, { startTime: 3000, value: 0.02 }];
  assert.ok(Math.abs(pireGroupeCls(decalages) - 0.09) < 1e-9);
});

test('CLS : un groupe ne dépasse pas 5 secondes', () => {
  const continu = Array.from({ length: 8 }, (_, i) => ({ startTime: i * 900, value: 0.01 }));
  assert.ok(pireGroupeCls(continu) < 0.08);
});

test('INP : la plus lente sous 50 interactions, le 98e centile au-delà', () => {
  assert.equal(valeurInp([]), 0);
  assert.equal(valeurInp([48, 120, 64]), 120);
  const cent = [...Array.from({ length: 98 }, () => 50), 400, 300];
  assert.equal(valeurInp(cent), 50); // les 2 plus lentes sur 100 sont écartées
});
