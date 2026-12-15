import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { problemesDeH1 } from './h1Uniques.ts';

describe('H1 uniques sur les pages pré-rendues', () => {
  it('accepte des pages avec un H1 chacune, tous différents', () => {
    assert.deepEqual(problemesDeH1([{ chemin: '/a/', h1: ['Où va l’aide ?'] }, { chemin: '/b/', h1: ['Quels pays ?'] }]), []);
  });

  it('refuse deux pages au même H1, même avec une autre casse ou une espace insécable', () => {
    const p = problemesDeH1([{ chemin: '/aide/', h1: ['Où va l’aide\u00a0?'] }, { chemin: '/aide/detaille/', h1: ['où va l’aide ?'] }]);
    assert.equal(p.length, 1);
    assert.match(p[0], /\/aide\/, \/aide\/detaille\//);
  });

  it('refuse une page sans H1 ou avec deux H1', () => {
    assert.equal(problemesDeH1([{ chemin: '/vide/', h1: [] }, { chemin: '/double/', h1: ['A', 'B'] }]).length, 2);
  });
});
