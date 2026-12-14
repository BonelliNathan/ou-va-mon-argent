import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFONDEURS, profondeursAtteintes } from './defilement.ts';

test('profondeur : paliers atteints selon le bas de l’écran', () => {
  const [a, b, c, d] = PROFONDEURS;
  assert.deepEqual(profondeursAtteintes(0, 100, 1000), []);
  assert.deepEqual(profondeursAtteintes(150, 100, 1000), [a]);
  assert.deepEqual(profondeursAtteintes(400, 100, 1000), [a, b]);
  assert.deepEqual(profondeursAtteintes(650, 100, 1000), [a, b, c]);
  assert.deepEqual(profondeursAtteintes(900, 100, 1000), [a, b, c, d]);
});

test('profondeur : bas de page à un pixel près, page vide ou invalide', () => {
  assert.equal(profondeursAtteintes(899.6, 100, 1000).length, PROFONDEURS.length);
  assert.deepEqual(profondeursAtteintes(0, 100, 0), []);
  assert.deepEqual(profondeursAtteintes(0, 100, NaN), []);
});
