import { test } from 'node:test';
import assert from 'node:assert/strict';
import { depuisParams, questions, simuler, versParams, type Reponses } from './questionnaire.ts';

test('mode simple : 6 questions au plus', () => { assert.ok(questions('simple').length <= 6); });

test('aller-retour dans l’adresse, « Je ne sais pas » compris', () => {
  const r: Reponses = { situation: 'couple', enfants: 2, revenu: 2500, revenuNet: true, revenu2: 'nsp', courses: 600, logement: 'locataire', voiture: 'oui', carburant: 'nsp', tabac: 0 };
  assert.deepEqual(depuisParams(versParams(r)), r);
});

test('ancien lien ?impot=2340 : lu tel quel', () => {
  const r = depuisParams('?impot=2340');
  assert.deepEqual(r, { impot: 2340 });
  const { res } = simuler(r!, 'simple');
  assert.equal(res.lignes.find((l) => l.id === 'ir')?.montant, 2340);
});

test('paramètres inconnus ou invalides ignorés', () => {
  assert.equal(depuisParams('?foo=1&log=chateau&rev=-5'), null);
});

test('tout « Je ne sais pas » : moyennes, rien de bloquant, tout marqué estimé', () => {
  const r: Reponses = { situation: 'nsp', revenu: 'nsp', courses: 'nsp', logement: 'nsp', voiture: 'nsp', tabac: 'nsp' };
  const { res, resolution } = simuler(r, 'simple');
  assert.ok(res.totalToi > 5000 && res.totalToi < 20000, String(res.totalToi));
  for (const k of ['revenu', 'courses', 'logement', 'voiture', 'tabac']) assert.ok(resolution.estimes.has(k), k);
});

test('cas 2 par le questionnaire (3 000 € brut, propriétaire, courses 500 €) : proche du moteur', () => {
  const r: Reponses = { situation: 'seul', enfants: 0, revenu: 3000, courses: 500, logement: 'proprietaire', voiture: 'nsp', tabac: 'nsp' };
  const { res } = simuler(r, 'simple');
  assert.ok(Math.abs(res.totalToi - 12636) <= 1, String(res.totalToi));
});

test('détaillé : micro-entrepreneur en couple avec un salarié', () => {
  const r: Reponses = { statut: 'ae', aeActivite: 'bnc', aeCa: 40000, situation: 'couple', enfants: 0, revenu2: 2000 };
  const { res } = simuler(r, 'detaille');
  assert.ok(res.lignes.some((l) => l.id === 'cot_ae'));
  assert.ok(res.lignes.some((l) => l.id === 'cot_sal'));
  assert.ok(res.totalEmployeur > 0);
});
