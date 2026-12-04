import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frParts } from './format.ts';

test('parts entières sans décimale, demi-parts avec', () => {
  assert.equal(frParts(3), '3');
  assert.equal(frParts(1), '1');
  assert.equal(frParts(2.5), '2,5');
});
