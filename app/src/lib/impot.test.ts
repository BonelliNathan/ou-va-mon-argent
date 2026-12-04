// Cas officiels : tableaux « Barème de l'impôt » de la brochure pratique IR 2026 (impots.gouv.fr, p. 373 à 378),
// qui donnent l'impôt (plafonnement et décote compris, avant seuil de recouvrement) selon le revenu net imposable
// et le nombre de parts (seul : 1 enfant = 1,5 part, 3 enfants = 3 parts ; couple : 3 enfants = 4 parts, 4 enfants = 5 parts). « Personnes seules » = célibataires ou concubins avec enfants (case T non cochée).
// Lancer : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { abattement10, calculIR, impotBareme, nombreDeParts, salaireVersImposable } from './impot.ts';

const seul: [number, number, number][] = [
  // [revenu net imposable, enfants, impôt du tableau]
  [17213, 0, 0], [17214, 0, 1], [17500, 0, 46], [20000, 0, 445], [30000, 0, 2104], [62000, 0, 11704], [100000, 0, 24801], [155000, 0, 47351],
  [30000, 1, 1116], [62000, 1, 9897], [100000, 1, 22994],
  [35000, 2, 988], [100000, 2, 21187], [62000, 3, 4476],
];
const couple: [number, number, number][] = [
  [32486, 0, 0], [33000, 0, 83], [60000, 0, 4208], [100000, 0, 16208],
  [45000, 2, 147], [54000, 2, 1585], [100000, 2, 12594], [56000, 3, 51], [200000, 4, 38759],
];

for (const [r, e, attendu] of seul) {
  test(`personne seule, ${e} enfant(s), ${r} € → ${attendu} €`, () => {
    assert.equal(calculIR(r, 'seul', e, false).impotAvantSeuil, attendu);
  });
}
for (const [r, e, attendu] of couple) {
  test(`couple, ${e} enfant(s), ${r} € → ${attendu} €`, () => {
    assert.equal(calculIR(r, 'couple', e).impotAvantSeuil, attendu);
  });
}

test('exemple de la brochure : couple, 2 enfants, 54 000 € → impôt brut 2 112 €', () => {
  assert.equal(Math.round(impotBareme(54000, 3)), 2112);
});
test('parts : couple 3 enfants = 4 ; seul 1 enfant case T = 2', () => {
  assert.equal(nombreDeParts('couple', 3), 4);
  assert.equal(nombreDeParts('seul', 1, true), 2);
  assert.equal(nombreDeParts('seul', 1, false), 1.5);
});
test('seuil de recouvrement : moins de 61 € → rien à payer', () => {
  const d = calculIR(17500, 'seul', 0);
  assert.equal(d.impotAvantSeuil, 46);
  assert.equal(d.impot, 0);
});
test('parent isolé : plafond de 4 262 € pour les 2 premières demi-parts', () => {
  // 2 parts, 100 000 € : barème 1 part 24 800,52 − 4 262 = 20 538,52 (plafonné), pas de décote.
  assert.equal(calculIR(100000, 'seul', 1, true).impotAvantSeuil, 20539);
});
test('déduction de 10 % : minimum 509 €, maximum 14 555 €', () => {
  assert.equal(abattement10(3000), 509);
  assert.equal(abattement10(30000), 3000);
  assert.equal(abattement10(300000), 14555);
  assert.equal(abattement10(400), 400);
});
test('salaire au SMIC 2026 (1 867,02 € brut × 12) : imposable ≈ 82 % du brut', () => {
  const s = salaireVersImposable(1867.02 * 12);
  assert.ok(Math.abs(s.netImposable / s.brut - 0.82) < 0.005, String(s.netImposable / s.brut));
});

// Profils d'exemple : impôt recalculé à la main avec l'article 197 du CGI (barème, décote), voir docs/methode-mon-argent.md.
import { estimerFoyer as estimer, netAnnuel, brutPourNetAnnuel } from './impot.ts';
test('Smic temps plein (22 768,20 € brut) : net 18 023 € comme service-public.fr, impôt 0 € (décote)', () => {
  assert.ok(Math.abs(netAnnuel(22768.2) - 18023.34) < 1, String(netAnnuel(22768.2)));
  assert.equal(estimer({ situation: 'seul', enfants: 0, parentIsole: false, bruts: [22768.2] }).ir.impot, 0);
});
test('couple, 2 enfants, deux salaires médians (2 190 € net/mois) : 3 parts, impôt 787 €', () => {
  const b = brutPourNetAnnuel(2190 * 12);
  const e = estimer({ situation: 'couple', enfants: 2, parentIsole: false, bruts: [b, b] });
  assert.equal(e.ir.parts, 3);
  assert.equal(e.ir.impot, 787);
});
test('cadre seul à 80 000 € brut : impôt 10 890 €', () => {
  assert.equal(estimer({ situation: 'seul', enfants: 0, parentIsole: false, bruts: [80000] }).ir.impot, 10890);
});
