import test from 'node:test';
import assert from 'node:assert/strict';

import { GAMES } from '../src/games/catalog.js';
import { OPEN_RANGE_META, OPEN_RANGES } from '../src/games/texas-holdem/open-ranges.js';
import { gameMatchesQuery } from '../src/lib/search.js';

function comboCount(hand) {
  if (hand.length === 2) return 6;
  return hand.endsWith('s') ? 4 : 12;
}

function weightedTotals(hands) {
  const totals = { raise: 0, call: 0, fold: 0 };

  for (const [hand, actions] of Object.entries(hands)) {
    const weight = comboCount(hand);
    totals.raise += (actions.raise / 100) * weight;
    totals.call += (actions.call / 100) * weight;
    totals.fold += (actions.fold / 100) * weight;
  }

  return Object.fromEntries(
    Object.entries(totals).map(([key, value]) => [key, Number((value / 1326 * 100).toFixed(2))]),
  );
}

test('the open snapshot contains all five opening positions', () => {
  assert.deepEqual(
    OPEN_RANGES.map((position) => position.label),
    ['UTG', 'HJ', 'CO', 'BTN', 'SB'],
  );
  assert.equal(OPEN_RANGE_META.solution, 'Cash6mGeneral_6mNL25R25_depth_100');
  assert.equal(OPEN_RANGE_META.stack, 100);
  assert.equal(OPEN_RANGE_META.stakes, 'NL25');

  const available = OPEN_RANGES.filter((position) => position.available);
  assert.deepEqual(
    available.map((position) => position.label),
    ['UTG', 'HJ', 'CO', 'BTN', 'SB'],
  );
  assert.equal(available.length, 5);
});

test('every available position includes all 169 hand classes and normalized frequencies', () => {
  for (const position of OPEN_RANGES.filter((item) => item.available)) {
    assert.equal(Object.keys(position.hands).length, 169, position.label);

    for (const [hand, actions] of Object.entries(position.hands)) {
      const sum = actions.raise + actions.call + actions.fold;
      assert.ok(
        Math.abs(sum - 100) <= 0.03,
        `${position.label}/${hand} sums to ${sum}`,
      );
    }
  }
});

test('the weighted aggregate matches the GTOWizard action bar figures', () => {
  const expected = {
    UTG: { raise: 17.49, call: 0, fold: 82.51 },
    HJ: { raise: 21.65, call: 0, fold: 78.35 },
    CO: { raise: 27.89, call: 0, fold: 72.11 },
    BTN: { raise: 40.56, call: 0, fold: 59.44 },
    SB: { raise: 34.41, call: 13.73, fold: 51.86 },
  };

  for (const position of OPEN_RANGES.filter((item) => item.available)) {
    assert.deepEqual(weightedTotals(position.hands), expected[position.label]);
  }
});

test('representative hands retain their exact mixed strategies', () => {
  const byLabel = Object.fromEntries(
    OPEN_RANGES.filter((position) => position.available)
      .map((position) => [position.label, position.hands]),
  );

  assert.deepEqual(byLabel.UTG.AA, { raise: 100, call: 0, fold: 0 });
  assert.deepEqual(byLabel.UTG.K7o, { raise: 0, call: 0, fold: 100 });
  assert.equal(byLabel.UTG.A9o.raise, 11.42);
  assert.equal(byLabel.HJ.A9o.raise, 83.05);
  assert.equal(byLabel.CO.A9o.raise, 100);
  assert.equal(byLabel.BTN.AA.raise, 100);
  assert.equal(byLabel.SB.AA.raise, 99.64);
  assert.equal(byLabel.SB.K7o.call, 61.51);
  assert.equal(byLabel.SB.K7o.fold, 1.74);
});

test('the catalogue can find the open-range tool', () => {
  const game = GAMES.find((item) => item.id === 'texas-holdem');

  assert.ok(game);
  assert.equal(gameMatchesQuery(game, 'open'), true);
  assert.equal(gameMatchesQuery(game, '开池'), true);
  assert.equal(gameMatchesQuery(game, 'rfi'), true);
});
