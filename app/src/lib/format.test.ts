import { test } from 'node:test';
import assert from 'node:assert/strict';
import { casseLisible, frNum, frParts } from './format.ts';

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

test('casseLisible : un texte tout en majuscules passe en casse de titre, mots-outils en minuscules', () => {
  assert.equal(casseLisible('CHARGE DE MISSION, MAIRIE DE PARIS'), 'Charge de Mission, Mairie de Paris');
  assert.equal(casseLisible('COLLABORATEUR, BASTIEN LACHAUD'), 'Collaborateur, Bastien Lachaud');
  assert.equal(casseLisible('MAIRE D\'ISSY-LES-MOULINEAUX'), 'Maire d\'Issy-les-Moulineaux');
});

test('casseLisible : un texte déjà en casse mixte reste tel quel', () => {
  assert.equal(casseLisible('professeur des écoles, Education nationale'), 'professeur des écoles, Education nationale');
  assert.equal(casseLisible('2020'), '2020');
});
