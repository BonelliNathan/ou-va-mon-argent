// Les 5 cas de référence de data/fiscalite/cas-tests.md (calculés par data/fiscalite/tools/cas_tests.py) : le moteur
// TypeScript doit retomber dessus à 1 € près. La consommation n'est pas plafonnée ici (comme dans cas_tests.py).
// Lancer : npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculer, employeurPrive, PARAMS, type Entree, type Resultat } from './fiscalite.ts';
import { netAnnuel } from './impot.ts';

const proche = (a: number, b: number, msg: string) => assert.ok(Math.abs(a - b) <= 1, `${msg} : ${Math.round(a)} au lieu de ${b}`);
const ligne = (r: Resultat, id: string) => r.lignes.find((l) => l.id === id)?.montant ?? 0;
const base: Omit<Entree, 'statut' | 'bruts' | 'logement'> = { situation: 'seul', enfants: 0, plafonnerConso: false };

function brutPourNet(net: number) {
  let lo = 0, hi = net * 2;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (netAnnuel(m) < net) lo = m; else hi = m; }
  return hi;
}

test('cas 1 : Smic, seul, locataire, courses 350 €/mois, carburant moyen → 7 432 € + 2 032 € employeur', () => {
  const r = calculer({ ...base, statut: 'salarie', bruts: [PARAMS.smic.annuel_brut], logement: 'locataire', courses: 350 * 12, carburant: PARAMS.carburant.moyenne_par_menage_eur_an });
  proche(ligne(r, 'cot_sal'), 2575, 'cotisations'); proche(ligne(r, 'csg'), 2170, 'CSG');
  assert.equal(r.ir, 0);
  proche(ligne(r, 'tva'), 2026, 'TVA'); proche(ligne(r, 'acc_energie'), 79, 'accise énergie'); proche(ligne(r, 'acc_carb'), 583, 'accise carburant');
  proche(r.totalToi, 7432, 'total'); proche(r.totalEmployeur, 2032, 'employeur');
  proche(employeurPrive(PARAMS.smic.annuel_brut).rgdu, 8199, 'RGDU');
});

test('cas 1 avec plafonnement : la consommation ne dépasse pas le revenu disponible', () => {
  const r = calculer({ ...base, plafonnerConso: true, statut: 'salarie', bruts: [PARAMS.smic.annuel_brut], logement: 'locataire', courses: 350 * 12, carburant: PARAMS.carburant.moyenne_par_menage_eur_an });
  assert.ok(r.consoPlafonnee);
  proche(r.consommation, 18023, 'consommation = revenu disponible');
  assert.ok(r.totalToi < 7432 && r.totalToi > 6500, `total ${r.totalToi}`);
});

test('cas 2 : 3 000 € brut/mois, cadre propriétaire, courses 500 €/mois, taxe foncière moyenne → 12 636 €', () => {
  const r = calculer({ ...base, statut: 'salarie', bruts: [36000], logement: 'proprietaire', courses: 500 * 12 });
  proche(ligne(r, 'ir'), 1495, 'IR'); proche(ligne(r, 'tf'), 1117, 'taxe foncière'); proche(ligne(r, 'tva'), 2148, 'TVA');
  proche(r.totalToi, 12636, 'total'); proche(r.totalEmployeur, 12581, 'employeur');
});

test('cas 3 : couple, 2 enfants, 2 salaires médians, courses 700 €/mois, locataire → 20 386 €', () => {
  const b = brutPourNet(2190 * 12);
  const r = calculer({ ...base, situation: 'couple', enfants: 2, statut: 'salarie', bruts: [b, b], logement: 'locataire', courses: 700 * 12 });
  proche(r.ir, 787, 'IR'); proche(ligne(r, 'tva'), 4862, 'TVA');
  proche(r.totalToi, 20386, 'total'); proche(r.totalEmployeur, 21344, 'employeur');
});

test('cas 4 : micro-entrepreneur BNC, 40 000 € de CA, locataire → 14 778 €', () => {
  const r = calculer({ ...base, statut: 'ae', bruts: [], ae: { activite: 'bnc', ca: 40000, versementLiberatoire: false }, logement: 'locataire' });
  proche(ligne(r, 'cot_ae'), 10240, 'cotisations'); proche(r.ir, 1468, 'IR');
  proche(r.totalToi, 14778, 'total'); assert.equal(r.totalEmployeur, 0);
});

test('cas 5 : salarié 50 000 €, PEA 5 000 €, loyers nus 10 000 €, propriétaire → 22 572 €', () => {
  const r = calculer({ ...base, statut: 'salarie', bruts: [50000], logement: 'proprietaire', taxeFonciere: 0, capital: { peaGains: 5000, loyersNus: 10000 } });
  proche(ligne(r, 'ir'), 4163, 'IR salaire'); proche(ligne(r, 'foncier'), 2100 + 1204, 'IR + PS foncier'); proche(ligne(r, 'placements'), 930, 'PS PEA');
  proche(r.totalToi, 22572, 'total'); proche(r.totalEmployeur, 20836, 'employeur');
});

test('tabac déclaré : accise ≈ 8,30 € et TVA ≈ 2,07 € par paquet à 12,43 €', () => {
  const sans = calculer({ ...base, statut: 'salarie', bruts: [30000], logement: 'locataire', tabacPaquetsSemaine: 0 });
  const avec = calculer({ ...base, statut: 'salarie', bruts: [30000], logement: 'locataire', tabacPaquetsSemaine: 1 });
  proche(ligne(avec, 'acc_tabac'), 8.30 * 52, 'accise annuelle');
  assert.equal(ligne(sans, 'acc_tabac'), 0);
});

test('versement libératoire : remplace l’impôt au barème', () => {
  const r = calculer({ ...base, statut: 'ae', bruts: [], ae: { activite: 'vente', ca: 30000, versementLiberatoire: true }, logement: 'locataire' });
  proche(ligne(r, 'vl'), 300, 'VL 1 %'); assert.equal(ligne(r, 'ir'), 0);
});

test('impôt connu (lien ?impot=) : remplace l’estimation', () => {
  const r = calculer({ ...base, statut: 'salarie', bruts: [36000], logement: 'locataire', impotConnu: 2340 });
  assert.equal(ligne(r, 'ir'), 2340);
});
