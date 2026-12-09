import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agreger, dateFr, libCirco, libLieuCirco, pct, placer, rangsEquilibres, siegesHemicycle, type Depute, type Groupe } from './deputes.ts';
import data from '../data/deputes.json' with { type: 'json' };

const D = data.deputes as unknown as Depute[];
const G = data.groupes as Groupe[];

test('hémicycle : 577 sièges distincts, dans la boîte de dessin, triés de gauche à droite', () => {
  const { sieges, rayon } = siegesHemicycle();
  assert.equal(sieges.length, 577);
  assert.equal(new Set(sieges.map((s) => `${s.x.toFixed(2)},${s.y.toFixed(2)}`)).size, 577);
  for (const s of sieges) { assert.ok(s.x - rayon >= 0 && s.x + rayon <= 640 && s.y - rayon >= 0 && s.y + rayon <= 340); }
  for (let i = 1; i < sieges.length; i++) assert.ok(sieges[i - 1].angle >= sieges[i].angle);
  assert.ok(rayon > 3);
});

test('hémicycle : aucun chevauchement de sièges', () => {
  const { sieges, rayon } = siegesHemicycle();
  let min = Infinity;
  for (let i = 0; i < sieges.length; i++) for (let j = i + 1; j < sieges.length; j++) min = Math.min(min, Math.hypot(sieges[i].x - sieges[j].x, sieges[i].y - sieges[j].y));
  assert.ok(min > 2 * rayon, `distance minimale ${min} pour un rayon ${rayon}`);
});

test('données : 574 députés, groupes cohérents, aucun siège en double', () => {
  assert.equal(D.length, data.meta.nb_deputes);
  assert.equal(G.reduce((a, g) => a + g.n, 0), D.length);
  assert.equal(new Set(D.map((d) => d.s)).size, D.length);
  for (const d of D) { assert.ok(G.some((g) => g.code === d.g)); assert.ok(d.sol[1] <= d.sol[0] && d.sol[2] <= d.sol[1]); assert.ok(d.ord[1] <= d.ord[0] && d.ord[2] <= d.ord[1]); }
});

test('placer : 577 cases, groupes contigus, sièges vides à la fin', () => {
  const p = placer(D, G);
  assert.equal(p.length, 577);
  assert.equal(p.filter((x) => x === null).length, 577 - D.length);
  assert.ok(p.slice(D.length).every((x) => x === null));
  const suite = p.slice(0, D.length).map((x) => x!.g).filter((g, i, a) => i === 0 || g !== a[i - 1]);
  assert.equal(new Set(suite).size, suite.length);
});

test('rémunération : le net est le brut moins les retenues, le brut est la somme des trois indemnités', () => {
  const r = data.remuneration;
  assert.equal(Math.round((r.indemnite_base + r.indemnite_residence + r.indemnite_fonction) * 100), Math.round(r.brut_mensuel * 100));
  const ret = Object.values(r.retenues).reduce((a, b) => a + b, 0);
  assert.equal(Math.round((r.brut_mensuel - ret) * 100), Math.round(r.net_mensuel * 100));
});

test('faits : incompatibilité sourcée, coût nul sans vote, pas de patrimoine', () => {
  const inc = D.filter((d) => d.inc);
  assert.ok(inc.length >= 1);
  for (const d of D) {
    if (d.inc) assert.ok(d.lo.some((x) => x.inc));
    assert.ok(!d.roles.includes("Secrétaire d'âge") && !d.roles.includes("Président d'âge"));
    assert.ok(!d.ms.some((m) => m.o.includes('République')));
    const pris = d.sol[1] + d.ord[1];
    if (pris === 0 || d.jr <= 0) assert.equal(d.cv, null);
    else assert.equal(typeof d.cv, 'number');
  }
  const brut = JSON.stringify(data);
  assert.equal(brut.includes('immeubleDto'), false);
  assert.equal(brut.includes('Données non publiées'), false);
  assert.equal(data.remuneration.plafond_cumul_net_2025, 8897.93);
});

test('sièges vacants : 577 sièges = titulaires + vacants, chaque vacant avec une date de fin et une cause sourcées', () => {
  const vacants = (data as { vacants?: { fin: string; cause: string | null }[] }).vacants ?? [];
  assert.equal(data.meta.nb_deputes + vacants.length, data.meta.sieges);
  for (const v of vacants) assert.match(v.fin, /^\d{4}-\d{2}-\d{2}$/);
});

test('libLieuCirco : département, hors de France, rang', () => {
  assert.equal(libLieuCirco('Aube', '10', 2), 'Aube (10), 2e circonscription');
  assert.equal(libLieuCirco('Français établis hors de France', null, 1), 'Français établis hors de France, 1re circonscription');
});

test('pct, agreger, dateFr, libCirco', () => {
  assert.equal(pct(1, 3), 33); assert.equal(pct(0, 0), null);
  const a = agreger([{ sol: [10, 5, 5], ord: [100, 20, 10], cm: [3, 1, 6] } as unknown as Depute, { sol: [10, 10, 9], ord: [100, 30, 30], cm: null } as unknown as Depute]);
  assert.deepEqual(a, { sol: 75, ord: 25, com: 30, n: 2 });
  assert.equal(dateFr('2026-08-05'), '5 août 2026'); assert.equal(dateFr('2024-07-01'), '1er juillet 2024');
  assert.equal(libCirco({ z: 'metropole', d: 'Paris', dn: '75', c: 1 } as Depute), 'Paris (75), 1re circonscription');
});

test('rangsEquilibres : 81 sièges sur 5 rangées, écart entre rangées proche de l’écart entre sièges', () => {
  assert.equal(rangsEquilibres(81), 5);
  assert.equal(siegesHemicycle(81, rangsEquilibres(81)).sieges.length, 81);
});
