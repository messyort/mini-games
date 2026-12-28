import test from 'node:test';
import assert from 'node:assert/strict';

import { parseRoute } from '../src/router.js';

test('the empty hash and root route open the home page', () => {
  assert.deepEqual(parseRoute(''), { name: 'home' });
  assert.deepEqual(parseRoute('#'), { name: 'home' });
  assert.deepEqual(parseRoute('#/'), { name: 'home' });
});

test('a known game route is parsed with its game id', () => {
  assert.deepEqual(parseRoute('#/game/mama-mia'), {
    name: 'game',
    gameId: 'mama-mia',
  });
  assert.deepEqual(parseRoute('#/game/mama-mia/'), {
    name: 'game',
    gameId: 'mama-mia',
  });
});

test('a rules route points at the game it belongs to', () => {
  assert.deepEqual(parseRoute('#/game/texas-holdem/rules'), {
    name: 'rules',
    gameId: 'texas-holdem',
  });
  assert.deepEqual(parseRoute('#/game/texas-holdem/rules/'), {
    name: 'rules',
    gameId: 'texas-holdem',
  });
});

test('an open-ranges route points at the game it belongs to', () => {
  assert.deepEqual(parseRoute('#/game/texas-holdem/open'), {
    name: 'open',
    gameId: 'texas-holdem',
  });
  assert.deepEqual(parseRoute('#/game/texas-holdem/open/'), {
    name: 'open',
    gameId: 'texas-holdem',
  });
});

test('unknown routes become the not-found route', () => {
  assert.deepEqual(parseRoute('#/game/does-not-exist/extra'), { name: 'not-found' });
  assert.deepEqual(parseRoute('#/somewhere-else'), { name: 'not-found' });
});
