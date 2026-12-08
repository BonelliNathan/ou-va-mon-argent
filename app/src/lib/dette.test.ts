import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import data from '../data/dette.json' with { type: 'json' };

describe('dette.json (DET2)', () => {
  it('les groupes exclusifs somment au total et les parts à 100 %', () => {
    const sommeMd = data.lignes.reduce((a, l) => a + l.md, 0);
    const sommePct = data.lignes.reduce((a, l) => a + l.pct, 0);
    assert.ok(Math.abs(sommeMd - data.total_md) < 0.002, `somme ${sommeMd} ≠ total ${data.total_md}`);
    assert.ok(Math.abs(sommePct - 100) < 0.05, `parts ${sommePct} ≠ 100`);
    assert.ok(Math.abs(data.residents_md + data.non_residents_md - data.total_md) < 0.002);
  });

  it('le trimestre et l’encours sont dans une fourchette crédible, sans chiffre inventé', () => {
    assert.equal(data.meta.periode, '2026-Q2');
    // Titres négociables de l'État, valeur de marché : de l'ordre de 2 000 à 3 500 Md€ en 2026, clairement sous la dette de Maastricht.
    assert.ok(data.total_md > 2000 && data.total_md < 3500, String(data.total_md));
    const m = data.comparaison_maastricht;
    assert.ok(m && m.md > data.total_md);
  });

  it('l’historique des non-résidents commence en 2008 et se termine au dernier trimestre', () => {
    const h = data.historique_non_residents;
    assert.ok(h.length >= 40);
    assert.equal(h[0].periode, '2008-Q1');
    assert.equal(h.at(-1)?.periode, data.meta.periode);
  });

  it('l’encours total de l’historique est cohérent avec la part à chaque trimestre', () => {
    const tolerancePoints = 0.1;
    for (const h of data.historique_non_residents) {
      if (h.md_total == null || h.pct == null) continue;
      const calculee = (100 * h.md_non_residents) / h.md_total;
      assert.ok(Math.abs(h.pct - calculee) <= tolerancePoints, `${h.periode} : part ${h.pct} % ≠ ${calculee.toFixed(2)} %`);
    }
  });

  it('l’encours total de 2008-T1 vaut non-résidents + résidents (997,7 Md€), pas W0', () => {
    const premier = data.historique_non_residents[0];
    assert.equal(premier.periode, '2008-Q1');
    assert.equal(premier.md_total, 997.682);
  });

  it('les libellés publics évitent le jargon « non-résidents »', () => {
    const ids = data.lignes.map((l) => l.id);
    assert.deepEqual(ids, ['non_residents', 'banque_de_france', 'banques', 'assurances', 'opc', 'menages', 'autres']);
    assert.equal(data.lignes[0].libelle, 'Investisseurs étrangers');
    assert.ok(data.lignes[0].definition.includes('non-résidents'));
    assert.equal(data.lignes.at(-1)?.libelle, 'Autres');
  });
});
