import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';
import { compterParFichierEtValeur, trouverChiffresEnDur } from './chiffresEnDur.ts';
import { EXCEPTIONS } from './chiffresEnDur.exceptions.ts';

const SRC = path.resolve(import.meta.dirname, '..');

describe('chiffres et années écrits en dur (.tsx et routes.ts)', () => {
  const trouves = compterParFichierEtValeur(trouverChiffresEnDur(SRC));
  const attendus = new Map(EXCEPTIONS.map((e) => [`${e.fichier} | ${e.valeur}`, e.occurrences]));

  it('chaque exception est justifiée', () => {
    for (const e of EXCEPTIONS) assert.ok(e.raison.trim().length > 10, `exception sans raison : ${e.fichier} ${e.valeur}`);
  });

  it('aucune nouvelle valeur en dur hors des exceptions listées', () => {
    const nouvelles = [...trouves].filter(([cle, n]) => n > (attendus.get(cle) ?? 0))
      .map(([cle, n]) => `${cle} : ${n} occurrence(s), ${attendus.get(cle) ?? 0} autorisée(s)`);
    assert.deepEqual(nouvelles, [], `Valeur en dur nouvelle : la tirer des données, ou l’ajouter aux exceptions avec une raison.\n${nouvelles.join('\n')}`);
  });

  it('aucune exception obsolète (valeur en dur retirée depuis)', () => {
    const obsoletes = [...attendus].filter(([cle, n]) => (trouves.get(cle) ?? 0) < n)
      .map(([cle, n]) => `${cle} : ${trouves.get(cle) ?? 0} occurrence(s), ${n} dans les exceptions`);
    assert.deepEqual(obsoletes, [], `Baisser ou retirer ces exceptions :\n${obsoletes.join('\n')}`);
  });
});
