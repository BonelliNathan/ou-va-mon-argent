import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import data from '../data/dette-interets.json' with { type: 'json' };
import { derniereExecution } from './detteInterets.ts';

describe('budget de l’État comparé aux intérêts', () => {
  it('prend l’exécution la plus récente, quel que soit l’ordre du fichier', () => {
    const budget = [
      { annee: 2026, statut: 'voté' },
      { annee: 2025, statut: 'exécuté' },
      { annee: 2024, statut: 'exécuté' },
      { annee: 2027, statut: 'proposé' },
    ];
    assert.equal(derniereExecution(budget)?.annee, 2025);
  });

  it('suit les données si une exécution plus récente est ajoutée', () => {
    const budget = [...data.budget_etat, { ...data.budget_etat[0], annee: 2026 }];
    assert.equal(derniereExecution(budget)?.annee, 2026);
  });

  it('renvoie undefined sans exécution', () => {
    assert.equal(derniereExecution([{ annee: 2027, statut: 'proposé' }]), undefined);
  });
});
