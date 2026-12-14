import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lignesReservees } from './taPart.ts';

test('sans impôt connu, le bloc ne réserve que la ligne du lien (bug du bloc vide, 14 déc. 2026)', () => {
  assert.equal(lignesReservees({ impotConnu: false, nbMissions: 5, avecNote: false }), 1);
  assert.equal(lignesReservees({ impotConnu: false, nbMissions: 1, avecNote: true }), 1);
});

test('avec un impôt connu, la hauteur couvre la répartition à venir', () => {
  assert.equal(lignesReservees({ impotConnu: true, nbMissions: 5, avecNote: false }), 10);
  assert.equal(lignesReservees({ impotConnu: true, nbMissions: 1, avecNote: true }), 6);
  assert.equal(lignesReservees({ impotConnu: true, nbMissions: 1, avecNote: false }), 3);
});
