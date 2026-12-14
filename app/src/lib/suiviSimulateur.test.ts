import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nombreNsp, proprietesResultat, proprietesSoumission, revenuBrutMensuel } from './suiviSimulateur.ts';
import { SEUILS_REVENU, TRANCHE_INCONNUE } from './tranches.ts';

const [bas, milieu] = SEUILS_REVENU;

test('revenu brut mensuel : brut tel quel, net converti en brut, auto-entrepreneur ÷ 12, absent = null', () => {
  assert.equal(revenuBrutMensuel({ revenu: 2000 }), 2000);
  assert.ok((revenuBrutMensuel({ revenu: 2000, revenuNet: true }) ?? 0) > 2000);
  assert.equal(revenuBrutMensuel({ statut: 'ae', aeCa: 24000 }), 2000);
  assert.equal(revenuBrutMensuel({}), null);
  assert.equal(revenuBrutMensuel({ revenu: 'nsp' }), null);
});

test('« Je ne sais pas » compté sur toutes les réponses', () => {
  assert.equal(nombreNsp({ statut: 'nsp', revenu: 'nsp', courses: 300, enfants: 2 }), 2);
  assert.equal(nombreNsp({}), 0);
});

test('soumission : tranche et comptes, jamais le montant exact', () => {
  const revenu = bas + 123;
  const p = proprietesSoumission({ statut: 'salarie', situation: 'couple', enfants: 2, revenu, courses: 'nsp' }, 'detaille');
  assert.deepEqual(p, { mode: 'detaille', revenu_tranche: `${bas}-${milieu}`, statut: 'salarie', situation: 'couple', nb_enfants: 2, nb_nsp: 1 });
  assert.ok(!Object.values(p).includes(revenu));
});

test('soumission sans réponse : valeurs inconnues, zéro enfant', () => {
  const p = proprietesSoumission({}, 'simple');
  assert.equal(p.revenu_tranche, TRANCHE_INCONNUE);
  assert.equal(p.statut, TRANCHE_INCONNUE);
  assert.equal(p.nb_enfants, 0);
});

test('résultat : tranche de revenu et tranche d’impôt, impôt inconnu = inconnu', () => {
  assert.equal(proprietesResultat({ revenu: bas - 1 }, 1234).impot_tranche, '1000-2000');
  assert.equal(proprietesResultat({}, null).impot_tranche, TRANCHE_INCONNUE);
  assert.equal(proprietesResultat({ revenu: bas - 1 }, 0).revenu_tranche, `<${bas}`);
});
