import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { BLOCS_TICKET, nombreEnLettres } from './ticketBlocs.ts';

const recap = readFileSync(new URL('../components/Recap.tsx', import.meta.url), 'utf8');

describe('blocs numérotés du ticket de la France', () => {
  it('chaque bloc de la liste est affiché une fois, avec son numéro', () => {
    BLOCS_TICKET.forEach((titre, i) => {
      const affiche = `${i + 1}. {BLOCS_TICKET[${i}]}`;
      assert.ok(recap.includes(affiche), `bloc « ${titre} » non affiché via la liste`);
    });
    const titresNumerotes = recap.match(/tk-groupe__titre">\d+\./g) ?? [];
    assert.equal(titresNumerotes.length, BLOCS_TICKET.length);
  });

  it('la phrase d’introduction annonce le nombre de blocs de la liste (sept)', () => {
    assert.ok(recap.includes('en {nombreEnLettres(BLOCS_TICKET.length)} blocs'));
    assert.equal(nombreEnLettres(BLOCS_TICKET.length), 'sept');
  });
});
