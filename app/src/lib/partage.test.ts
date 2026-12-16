import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LIBELLE_TAILLE_MINI, SIGLES_NON_DEFINIS, anneeDuTicket, choisirAvant, lisibleSurImage, lienPublic, ligneUtile, lireNombre, nomFichier, pdfDepuisJpeg, taillePolice, urlCourte, type LigneTicket } from './partage.ts';

test('lecture des montants affichés', () => {
  assert.equal(lireNombre('≈ 10 618 €'), 10618);
  assert.equal(lireNombre('15,1 M $'), 15.1);
  assert.equal(lireNombre('···'), null);
  assert.equal(lireNombre('\u2212137 €'), -137);
});

test('mise en avant : les 2 plus fortes, hors employeur, dans l’ordre du ticket', () => {
  const l: LigneTicket[] = [
    { label: 'Cotisations', valeur: '2 575 €', n: 2575 }, { label: 'CSG', valeur: '2 170 €', n: 2170 },
    { label: 'TVA', valeur: '≈ 2 026 €', n: 2026 }, { label: 'Patronales', valeur: '≈ 2 032 €', n: 2032, employeur: true },
    { label: 'Tabac', valeur: '···', n: null },
  ];
  assert.deepEqual(choisirAvant(l), [0, 1]);
  assert.deepEqual(choisirAvant(l, 3), [0, 1, 2]);
});

test('mise en avant : « Ta part » d’abord, pas de comparaison entre unités', () => {
  const l: LigneTicket[] = [
    { label: 'Versé à l’UE', valeur: '25,9 Md€', n: 25.9 }, { label: 'Revenu en France', valeur: '16,4 Md€', n: 16.4 },
    { label: 'Ta part versée', valeur: '374 €', n: 374 }, { label: 'Ta part du solde', valeur: '\u2212137 €', n: -137 },
    { label: 'Relance', valeur: '34,2 / 40,3 Md€', n: 34.2 },
  ];
  assert.deepEqual(choisirAvant(l, 2, 'Md€'), [0, 2]); // « Relance 34,2 / 40,3 » est un rapport : écarté
  const aide: LigneTicket[] = [{ label: 'dont multilatérales', valeur: '6 687 M $', n: 6687 }, { label: 'dont Afrique', valeur: '3 339 M $', n: 3339 }, { label: 'Ta part', valeur: '42 €', n: 42 }];
  assert.deepEqual(choisirAvant(aide, 2, 'M $'), [0, 2]);
});

test('mise en avant, ticket aide : les 2 canaux additifs, jamais la répartition par zone ni les « dont »', () => {
  const l: LigneTicket[] = [
    { groupe: 'En direct', label: 'Aide bilatérale', valeur: '8 387 M $', n: 8387 },
    { groupe: 'Indirectement', label: 'Contributions aux organisations', valeur: '6 687 M $', n: 6687 },
    { groupe: 'Indirectement', label: 'Union européenne', valeur: '3 822 M $', n: 3822, dont: true },
    { groupe: 'Dons et prêts', label: 'Dons', valeur: '6 617 M $', n: 6617, dont: true },
    { groupe: 'Où va l’aide', label: 'Afrique', valeur: '3 339 M $', n: 3339, repartition: true },
    { groupe: 'Où va l’aide', label: 'Asie', valeur: '9 999 M $', n: 9999, repartition: true },
  ];
  assert.deepEqual(choisirAvant(l, 2, 'M $'), [0, 1]);
});

test('lignes gardées sur l’image', () => {
  assert.ok(ligneUtile('≈ 207 €') && ligneUtile('aucun') && ligneUtile('0 €'));
  assert.ok(!ligneUtile('···') && !ligneUtile('Calcule-la'));
});

test('adresse courte et nom de fichier', () => {
  assert.equal(urlCourte('https://bonellinathan.github.io/ou-va-mon-argent/mon-argent/?rev=2400&cou=400'), 'bonellinathan.github.io/ou-va-mon-argent/mon-argent');
  assert.equal(nomFichier({ titre: 'Ton ticket', sous: '', lignes: [], lien: '', source: '' }, 'story', 'png'), 'ou-va-mon-argent-ton-ticket-story.png');
});

test('PDF d’une page : structure valide (xref pointe sur chaque objet), image JPEG et lien', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
  const pdf = pdfDepuisJpeg(jpeg, 1080, 1920, 'https://exemple.fr/a?b=(1)');
  const txt = new TextDecoder('latin1').decode(pdf);
  assert.ok(txt.startsWith('%PDF-1.4'));
  assert.ok(txt.includes('/DCTDecode') && txt.includes('/Width 1080') && txt.includes('/URI (https://exemple.fr/a?b=\\(1\\))'));
  const xref = Number(txt.match(/startxref\n(\d+)/)![1]);
  assert.ok(txt.slice(xref).startsWith('xref'));
  const offs = [...txt.slice(xref).matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
  assert.equal(offs.length, 6);
  offs.forEach((o, i) => assert.ok(txt.slice(o).startsWith(`${i + 1} 0 obj`), `objet ${i + 1}`));
});

test('le lien partagé porte l’adresse publique, jamais localhost ni un port', () => {
  for (const local of ['http://localhost:4265/ticket-de-la-france/?impot=1200', 'http://127.0.0.1:5173/deputes/', 'https://ou-va-mon-argent.fr/mon-argent/?a=1#x']) {
    const l = lienPublic(local);
    assert.doesNotMatch(l, /localhost|127\.0\.0\.1|:\d+\//);
    assert.ok(urlCourte(l).startsWith('ou-va-mon-argent.fr/'), l);
  }
  assert.equal(lienPublic('http://localhost:4265/ticket-de-la-france/?impot=1200'), 'https://ou-va-mon-argent.fr/ticket-de-la-france/?impot=1200');
});

test('les libellés de l’image gardent la même taille, quelle que soit leur longueur', () => {
  const largeur = (n: number) => (px: number) => n * px * 0.55;
  const tailles = [5, 30, 80].map((n) => taillePolice(largeur(n), 600, 34, LIBELLE_TAILLE_MINI));
  assert.deepEqual(tailles, [34, 34, 34]);
});

test('ticket de la France : recettes − dépenses + autres comptes = déficit à financer (article 147)', () => {
  const e = JSON.parse(readFileSync(new URL('../data/recap.json', import.meta.url), 'utf8')).etat_2026;
  const solde = e.recettes_nettes_meur - e.depenses_meur + e.budgets_annexes_meur + e.comptes_speciaux_meur;
  assert.ok(Math.abs(solde - e.solde_general_meur) <= 1, 'écart d’arrondi de l’article 147 au plus 1 M€');
  assert.equal(Math.round(solde / 100) / 10, -e.deficit_a_financer_md);
});

test('mise en avant choisie parmi les lignes « garde » quand le ticket en a', () => {
  const l = (label: string, n: number, garde?: boolean): LigneTicket => ({ label, valeur: `${n} Md€`, n, garde });
  const lignes = [l('Reste', 319.2, true), l('Dépenses', 452.7, true), l('Déficit', 133.5, true), l('Dette', 3595.5)];
  assert.deepEqual(choisirAvant(lignes, 2, 'Md€'), [0, 1]);
});

test('ticket de la France : les lignes « déficit » affichées, additionnées telles quelles, donnent le total à l’arrondi près', () => {
  const e = JSON.parse(readFileSync(new URL('../data/recap.json', import.meta.url), 'utf8')).etat_2026;
  const arrondi = (meur: number, d: number) => Math.round(meur / 10 ** (3 - d)) / 10 ** d;
  const budgetGeneral = arrondi(-e.solde_budget_general_meur, 1);
  const autres = arrondi(-(e.solde_general_meur - e.solde_budget_general_meur), 2);
  assert.ok(budgetGeneral > 0 && autres > 0, 'les deux déficits s’affichent dans le même sens');
  assert.ok(Math.abs(budgetGeneral + autres - e.deficit_a_financer_md) <= 0.05 + 1e-9, `${budgetGeneral} + ${autres} ≠ ${e.deficit_a_financer_md}`);
});

test('image de partage : aucun sigle non défini, aucune ligne datée d’une autre année que le ticket', () => {
  const annee = anneeDuTicket('Ce que coûte un député', 'Montants officiels 2026, par mois (brut sauf mention)');
  assert.equal(annee, 2026);
  assert.equal(lisibleSurImage('Plafond DGCL au 1er janvier 2025', annee), false);
  for (const s of SIGLES_NON_DEFINIS) assert.equal(lisibleSurImage(`Montant ${s}`, annee), false, s);
  assert.equal(lisibleSurImage('Solde net de la France, 2025', 2026), false);
  assert.equal(lisibleSurImage('Versé au budget de l’UE, 2026', 2026), true);
  assert.equal(lisibleSurImage('Net avant impôt', annee), true);
  assert.equal(lisibleSurImage('Aide au développement, 2024', null), true);
});
