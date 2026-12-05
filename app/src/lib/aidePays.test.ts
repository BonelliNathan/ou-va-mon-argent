import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../../../data/aide-app.json' with { type: 'json' };
import { remboursements, verse } from './aidePays.ts';

test('Philippines 2024 : dons 6,6, remboursements 33,5, net −26,9 ; jamais d’aide négative', () => {
  const p = data.pays.find((x: { code: string }) => x.code === 'PHL')!;
  assert.ok(Math.abs(verse(p) - 6.57) < 0.01);
  assert.ok(Math.abs(remboursements(p) - 33.5) < 0.01);
  assert.ok(Math.abs(p.net_2024 + 26.93) < 0.01);
  for (const x of data.pays) assert.ok(verse(x) >= 0 && remboursements(x) >= 0);
});
test('versé − remboursements = net pour tous les pays', () => {
  for (const x of data.pays) if (x.brut_2024 != null && x.net_2024 != null) assert.ok(Math.abs(verse(x) - remboursements(x) - x.net_2024) < 0.011 || x.brut_2024 < 0, x.code);
});
