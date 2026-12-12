import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import data from '../data/retraites.json' with { type: 'json' };
import { capitalAccumule, cotisationsRetraite, dureeDeReference, plafondsTranche2, renteAnnuelle, rendements } from './retraites.ts';

const c = data.cotisations_simulateur;

describe('simulateur retraites', () => {
  it('lit le nombre de plafonds de la tranche 2 dans son libellé', () => {
    assert.ok(plafondsTranche2() > 1);
  });
  it('sous le plafond, applique les taux de la tranche 1', () => {
    const r = cotisationsRetraite(c.pass_annuel_euros / 2);
    assert.equal(Math.round(r.salarie * 100), Math.round(c.pass_annuel_euros / 2 * c.salarie.tranche_1_pct));
    assert.equal(Math.round(r.total), Math.round(r.salarie + r.employeur));
  });
  it('au-delà du dernier plafond, plus rien n’est cotisé', () => {
    const max = plafondsTranche2() * c.pass_annuel_euros;
    assert.equal(cotisationsRetraite(max).total, cotisationsRetraite(max * 2).total);
  });
  it('capital et rente sont cohérents (rente sur n ans d’un capital = versements inverses)', () => {
    const cap = capitalAccumule(1000, 0.05, 30);
    assert.ok(cap > 30000);
    assert.equal(capitalAccumule(1000, 0, 10), 10000);
    assert.equal(renteAnnuelle(10000, 0, 10), 1000);
    assert.ok(Math.abs(renteAnnuelle(cap, 0.05, 30) * 30 - cap) < cap);
  });
  it('choisit la fenêtre historique la plus proche et des scénarios ordonnés', () => {
    assert.equal(dureeDeReference(33), '30');
    assert.equal(dureeDeReference(12), '20');
    assert.equal(dureeDeReference(45), '40');
    for (const d of [20, 30, 40]) {
      const r = rendements(d);
      assert.ok(r.prudent < r.median && r.median < r.optimiste);
    }
  });
});
