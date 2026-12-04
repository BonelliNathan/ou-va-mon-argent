import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frNum, frParts } from './format.ts';

test('parts entières sans décimale, demi-parts avec', () => {
  assert.equal(frParts(3), '3');
  assert.equal(frParts(1), '1');
  assert.equal(frParts(2.5), '2,5');
});

const F = '\u202f';
test('frNum : milliers groupés dès 4 chiffres par une espace fine insécable', () => {
  assert.equal(frNum(1714), `1${F}714`);
  assert.equal(frNum(999), '999');
  assert.equal(frNum(15074.5, 1), `15${F}074,5`);
  assert.equal(frNum(1234567.891, 2), `1${F}234${F}567,89`);
  assert.equal(frNum(448289708907), `448${F}289${F}708${F}907`);
});
test('frNum : décimales, arrondi, négatifs, valeurs absentes', () => {
  assert.equal(frNum(0.5, 0), '1');
  assert.equal(frNum(2.345, 1), '2,3');
  assert.equal(frNum(-3.44, 1), '−3,4');
  assert.equal(frNum(-0.01, 1), '0,0');
  assert.equal(frNum(1000, 2), `1${F}000,00`);
  assert.equal(frNum(null), '—');
  assert.equal(frNum(Number.NaN), '—');
});
