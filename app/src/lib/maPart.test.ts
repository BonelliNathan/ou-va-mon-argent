import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avecImpot, impotCourant, impotDepuisRecherche, memoriserImpot, partsMissions, type Stockage } from './maPart.ts';
import { MISSION_APD, totalNet, type Simulateur } from './budget.ts';

const sim = {
  budget: { missions: [
    { nom: MISSION_APD, cp: 3_000_000_000 }, { nom: 'Défense', cp: 6_000_000_000 },
    { nom: 'Culture', cp: 1_000_000_000 }, { nom: 'Remboursements et dégrèvements', cp: 90_000_000_000 },
  ] },
} as unknown as Simulateur;

function memoire(): Stockage & { valeur?: string } {
  const m: Stockage & { valeur?: string } = { getItem: () => m.valeur ?? null, setItem: (_k, v) => { m.valeur = v; } };
  return m;
}

test('l’impôt se lit dans l’adresse, sinon rien', () => {
  assert.equal(impotDepuisRecherche('?impot=2000'), 2000);
  assert.equal(impotDepuisRecherche('?impot=2000,6'), 2001);
  assert.equal(impotDepuisRecherche(''), null);
  assert.equal(impotDepuisRecherche('?impot=0'), null);
  assert.equal(impotDepuisRecherche('?impot=abc'), null);
});

test('la part est proportionnelle aux crédits, hors remboursements, arrondie à l’euro', () => {
  assert.equal(totalNet(sim), 10_000_000_000);
  assert.deepEqual(partsMissions(sim, 2000, [MISSION_APD, 'Défense', 'Culture']), [
    { nom: MISSION_APD, montant: 600 }, { nom: 'Défense', montant: 1200 }, { nom: 'Culture', montant: 200 },
  ]);
  assert.deepEqual(partsMissions(sim, 1001, ['Culture']), [{ nom: 'Culture', montant: 100 }]);
});

test('une mission absente des données est omise, jamais inventée', () => {
  assert.deepEqual(partsMissions(sim, 2000, ['Mission fantôme', 'Remboursements et dégrèvements']), []);
});

test('l’impôt de l’adresse est mémorisé, puis repris quand l’adresse n’en a plus', () => {
  const m = memoire();
  assert.equal(impotCourant('', m), null);
  assert.equal(impotCourant('?impot=2340', m), 2340);
  assert.equal(m.valeur, '2340');
  assert.equal(impotCourant('', m), 2340);
  assert.equal(impotCourant('?impot=1000', m), 1000);
  memoriserImpot(-5, m);
  assert.equal(impotCourant('', m), 1000);
});

test('propagation : ?impot= ajouté aux liens sans paramètre, ancre conservée', () => {
  assert.equal(avecImpot('/aide/', 2000), '/aide/?impot=2000');
  assert.equal(avecImpot('/aide/#ukraine', 2000.4), '/aide/?impot=2000#ukraine');
  assert.equal(avecImpot('/mon-argent/?rev=2400', 2000), '/mon-argent/?rev=2400');
  assert.equal(avecImpot('/aide/', null), '/aide/');
});
