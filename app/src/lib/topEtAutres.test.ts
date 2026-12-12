import { test } from 'node:test';
import assert from 'node:assert/strict';
import { libelleAutres, soitParHabitant, texteEtAutres, topEtAutres } from './topEtAutres.ts';

const lignes = (valeurs: number[]) => valeurs.map((v, i) => ({ nom: `l${i}`, v }));
const valeur = (l: { v: number }) => l.v;

test('liste longue : top n triés, le reste est sommé à partir des données', () => {
  const r = topEtAutres(lignes([3, 50, 10, 7, 40, 20, 1, 5]), 5, valeur);
  assert.deepEqual(r.principales.map(valeur), [50, 40, 20, 10, 7]);
  assert.deepEqual(r.autres.map(valeur), [5, 3, 1]);
  assert.equal(r.sommeAutres, 9);
});

test('la somme des lignes visibles et des autres redonne le total', () => {
  const items = lignes([12.5, 3.25, 8, 1, 30, 4, 9, 2]);
  const r = topEtAutres(items, 5, valeur);
  const total = items.reduce((s, l) => s + l.v, 0);
  assert.equal(r.principales.reduce((s, l) => s + l.v, 0) + r.sommeAutres, total);
});

test('liste de 6 lignes ou moins : aucun regroupement', () => {
  const r = topEtAutres(lignes([1, 2, 3, 4, 5, 6]), 5, valeur);
  assert.equal(r.principales.length, 6);
  assert.deepEqual(r.autres, []);
  assert.equal(r.sommeAutres, 0);
});

test('7 lignes : 5 gardées, 2 regroupées ; la liste d’origine n’est pas modifiée', () => {
  const items = lignes([1, 2, 3, 4, 5, 6, 7]);
  const r = topEtAutres(items, 5, valeur);
  assert.equal(r.autres.length, 2);
  assert.equal(r.sommeAutres, 3);
  assert.deepEqual(items.map(valeur), [1, 2, 3, 4, 5, 6, 7]);
});

test('liste vide', () => {
  assert.deepEqual(topEtAutres([], 5, valeur), { principales: [], autres: [], sommeAutres: 0 });
});

test('libellés : « Autres (n) » et « et n autres … » avec pluriel', () => {
  assert.equal(libelleAutres(7), 'Autres (7)');
  assert.equal(libelleAutres(7, 'missions'), 'Autres missions (7)');
  assert.equal(texteEtAutres(1, 'acheteur', 'acheteurs'), 'et 1 autre acheteur');
  assert.equal(texteEtAutres(7, 'acheteur', 'acheteurs'), 'et 7 autres acheteurs');
});

test('soitParHabitant : calculé depuis la population, absent sans population', () => {
  assert.equal(soitParHabitant(68_000_000 * 12, 68_000_000), 'soit 12\u00a0€ par habitant');
  assert.equal(soitParHabitant(100, null), null);
  assert.equal(soitParHabitant(100, 0), null);
});
