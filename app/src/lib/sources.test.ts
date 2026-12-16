// Pied de page des images de partage et cohérence des chiffres du ticket de la France (loi de finances 2026, art. 147).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { lireSources, piedDeSources, SOURCES } from './sources.ts';
import { piedImage, type ModeleTicket } from './partage.ts';

const recapTsx = readFileSync(new URL('../components/Recap.tsx', import.meta.url), 'utf8');
const recap = JSON.parse(readFileSync(new URL('../data/recap.json', import.meta.url), 'utf8'));
const E = recap.etat_2026;

describe('pied de page dérivé des lignes affichées', () => {
  it('cite chaque source une fois, dans l’ordre du registre, sans « Estimation » si rien n’est estimé', () => {
    assert.equal(piedDeSources([{ sources: ['insee', 'lfi2026'] }, { sources: ['eurostat', 'lfi2026'] }]),
      `Sources : ${SOURCES.lfi2026}, ${SOURCES.eurostat}, ${SOURCES.insee}.`);
    assert.equal(piedDeSources([{ sources: ['decp'] }]), `Source : ${SOURCES.decp}.`);
  });
  it('« Estimation » seulement si une ligne affichée est estimée', () => {
    assert.match(piedDeSources([{ sources: ['impots'], estime: true }]), /Estimation\.$/);
    assert.doesNotMatch(piedDeSources([{ sources: ['impots'], estime: false }]), /Estimation/);
  });
  it('une ligne retirée de l’image ne cite pas sa source', () => {
    const m: ModeleTicket = {
      titre: 'T', sous: '', lien: '', total: { label: 'Total', valeur: '1', n: 1, hint: '', sources: ['lfi2026'] },
      lignes: [{ label: 'Dette', valeur: '2', n: 2, sources: ['eurostat'] }, { label: 'Aide', valeur: '3', n: 3, sources: ['ocde'] }, { label: 'Toi', valeur: '4', n: 4, sources: ['impots'], estime: true }],
    };
    assert.equal(piedImage(m, [m.lignes[0]]), `Sources : ${SOURCES.lfi2026}, ${SOURCES.eurostat}.`);
    assert.equal(piedImage(m, m.lignes), `Sources : ${SOURCES.lfi2026}, ${SOURCES.eurostat}, ${SOURCES.ocde}, ${SOURCES.impots}. Estimation.`);
  });
  it('une source inconnue est une erreur, pas un texte libre', () => {
    assert.throws(() => lireSources('lfi2026 ocdee'), /ocdee/);
    assert.deepEqual(lireSources(null), []);
  });
  it('plus aucun pied de page écrit à la main sur les tickets', () => {
    for (const f of ['Recap', 'Simulateur', 'Hero', 'Europe', 'Deputes', 'Eurodeputes']) {
      const src = readFileSync(new URL(`../components/${f}.tsx`, import.meta.url), 'utf8');
      assert.doesNotMatch(src, /<Metrics[^>]*\ssource=/, `${f}.tsx : pied de page en texte libre`);
    }
  });
});

describe('ticket de la France : chiffres cohérents avec l’article 147', () => {
  it('recettes nettes = fiscales + non fiscales − prélèvements sur recettes', () => {
    assert.equal(E.recettes_fiscales_nettes_meur + E.recettes_non_fiscales_meur - E.prelevements_sur_recettes_meur, E.recettes_nettes_meur);
  });
  it('déficit du budget général = dépenses − recettes nettes', () => {
    assert.equal(E.recettes_nettes_meur - E.depenses_meur, E.solde_budget_general_meur);
  });
  it('le total affiché est le solde général (déficit), arrondi au dixième de milliard', () => {
    assert.equal(E.deficit_a_financer_md, Math.round(-E.solde_general_meur / 100) / 10);
    assert.notEqual(E.deficit_a_financer_md, E.emission_dette_md);
  });
  it('libellés : un déficit, pas un emprunt ; l’écart avec le budget général est expliqué', () => {
    assert.doesNotMatch(recapTsx, /à emprunter|doit emprunter/);
    assert.match(recapTsx, /Déficit de l’État en 2026, à financer par l’emprunt/);
    assert.match(recapTsx, /label="Déficit des autres comptes de l’État" valeur=\{md\(-ecartHorsBudgetGeneral, 2\)\}/);
    assert.match(recapTsx, /E\.budgets_annexes_meur/);
    assert.match(recapTsx, /E\.comptes_speciaux_meur/);
    assert.match(recapTsx, /E\.solde_general_meur - E\.solde_budget_general_meur/);
  });
});
