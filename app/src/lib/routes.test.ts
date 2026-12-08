import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import niches from '../data/niches.json' with { type: 'json' };
import { ROUTES } from '../routes.ts';

describe('description SEO de /niches-fiscales/', () => {
  it('tire le montant et l’année des données des niches', () => {
    const route = ROUTES.find((r) => r.path === '/niches-fiscales/');
    const annee = niches.meta.annee.match(/\d{4}/)?.[0];
    assert.ok(route);
    assert.ok(route.description.includes(`environ ${Math.round(niches.total_meur / 1000)} Md€ de recettes en ${annee}`), route.description);
  });
});
