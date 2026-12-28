import test from 'node:test';
import assert from 'node:assert/strict';

import { GAMES } from '../src/games/catalog.js';
import {
  OUTS_STREETS,
  PAIR_RANKS,
  POCKET_PAIR_FLOP,
  RIVER,
  SEVEN_CARD_HANDS,
  SEVEN_CARD_TOTAL,
  STARTING_HAND,
  SUITED_FLOP_FLUSH,
  UNPAIRED_FLOP,
  combinations,
  formatPercent,
  higherRanks,
  outsChance,
  overcardChance,
  pairLabel,
} from '../src/games/texas-holdem/odds.js';
import { RIVER_ROWS, QUICK_STATS } from '../src/games/texas-holdem/content.js';
import { filterGames, gameMatchesQuery } from '../src/lib/search.js';

function assertClose(actual, expected, epsilon = 1e-12) {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `expected ${actual} to be within ${epsilon} of ${expected}`,
  );
}

test('combinations uses the exact totals for a 52-card deck', () => {
  assert.equal(combinations(50, 3), 19_600);
  assert.equal(combinations(50, 5), 2_118_760);
  assert.equal(combinations(52, 7), 133_784_560);
  assert.equal(combinations(5, 0), 1);
  assert.equal(combinations(5, -1), 0);
  assert.equal(combinations(5, 6), 0);
});

test('starting-hand probabilities use the standard 52-card deck', () => {
  assertClose(STARTING_HAND.pocketPair, 3 / 51);
  assertClose(STARTING_HAND.suited, 12 / 51);
  assert.equal(formatPercent(STARTING_HAND.pocketPair), '5.88%');
  assert.equal(formatPercent(STARTING_HAND.suited), '23.5%');
});

test('unpaired flop probabilities match the usual 32.4% and 1.35% figures', () => {
  assertClose(UNPAIRED_FLOP.atLeastOnePair, 1 - 13244 / 19600);
  assert.equal(formatPercent(UNPAIRED_FLOP.atLeastOnePair), '32.4%');
  assert.equal(formatPercent(UNPAIRED_FLOP.twoPair), '2.02%');
  assert.equal(formatPercent(UNPAIRED_FLOP.trips), '1.35%');
  assert.equal(formatPercent(UNPAIRED_FLOP.fullHouse), '0.09%');
  assert.equal(formatPercent(UNPAIRED_FLOP.quads), '0.01%');
});

test('pocket-pair flop probabilities distinguish a set from set or better', () => {
  assertClose(POCKET_PAIR_FLOP.setOrBetter, 2304 / 19600);
  assertClose(POCKET_PAIR_FLOP.set, 2112 / 19600);
  assert.equal(formatPercent(POCKET_PAIR_FLOP.setOrBetter), '11.8%');
  assert.equal(formatPercent(POCKET_PAIR_FLOP.set), '10.8%');
  assert.equal(formatPercent(POCKET_PAIR_FLOP.fullHouse), '0.73%');
  assert.equal(formatPercent(POCKET_PAIR_FLOP.quads), '0.24%');
});

test('flush and river probabilities are computed from the remaining deck', () => {
  assertClose(SUITED_FLOP_FLUSH, 165 / 19600);
  assert.equal(formatPercent(SUITED_FLOP_FLUSH), '0.84%');
  assert.equal(formatPercent(RIVER.unpairedAtLeastOnePair), '48.7%');
  assert.equal(formatPercent(RIVER.unpairedTripsOrBetter), '4.67%');
  assert.equal(formatPercent(RIVER.pocketPairSetOrBetter), '19.2%');
  assert.equal(formatPercent(RIVER.suitedFlush), '6.4%');
});

test('overcard probabilities handle the full pair-rank range', () => {
  assert.equal(PAIR_RANKS.length, 13);
  assert.equal(pairLabel(12), 'QQ');
  assert.equal(pairLabel(14), 'AA');
  assert.deepEqual(higherRanks(12), ['K', 'A']);
  assert.deepEqual(higherRanks(14), []);

  assert.equal(overcardChance(14, 3), 0);
  assert.equal(overcardChance(14, 5), 0);
  assert.equal(overcardChance(2, 3), 1);
  assert.equal(overcardChance(2, 5), 1);
  assert.equal(formatPercent(overcardChance(13, 3)), '22.6%');
  assert.equal(formatPercent(overcardChance(13, 5)), '35.3%');
  assert.equal(formatPercent(overcardChance(12, 3)), '41.4%');
  assert.equal(formatPercent(overcardChance(12, 5)), '59.9%');
  assert.equal(formatPercent(overcardChance(10, 3)), '69.5%');
  assert.equal(formatPercent(overcardChance(10, 5)), '86.9%');
});

test('outs use exact hypergeometric probabilities', () => {
  assertClose(outsChance(9, 1, OUTS_STREETS.flop.unseen), 9 / 47);
  assertClose(outsChance(9, 2, OUTS_STREETS.flop.unseen), 1 - 703 / 1081);
  assertClose(outsChance(9, 1, OUTS_STREETS.turn.unseen), 9 / 46);

  assert.equal(outsChance(0, 2, 47), 0);
  assert.equal(outsChance(-3, 2, 47), 0);
  assert.equal(outsChance(60, 1, 47), 1);
  assert.equal(outsChance(9, 2, 47), 0.3496762257169288);
  assert.equal(formatPercent(outsChance(9, 1, 47)), '19.1%');
  assert.equal(formatPercent(outsChance(9, 2, 47)), '35%');
  assert.equal(formatPercent(outsChance(4, 2, 47)), '16.5%');
});

test('seven-card categories cover all hands and sum to the known total', () => {
  const totalCount = SEVEN_CARD_HANDS.reduce((sum, hand) => sum + hand.count, 0);
  const totalProbability = SEVEN_CARD_HANDS.reduce(
    (sum, hand) => sum + hand.probability,
    0,
  );

  assert.equal(totalCount, SEVEN_CARD_TOTAL);
  assertClose(totalProbability, 1);
  assert.equal(SEVEN_CARD_HANDS.length, 9);
  assert.equal(formatPercent(SEVEN_CARD_HANDS.find((hand) => hand.id === 'onePair').probability), '43.8%');
  assert.equal(formatPercent(SEVEN_CARD_HANDS.find((hand) => hand.id === 'straightFlush').probability), '0.03%');
});

test('percent formatting keeps rare values useful and removes trailing zeroes', () => {
  assert.equal(formatPercent(0), '0%');
  assert.equal(formatPercent(0.0001020408), '0.01%');
  assert.equal(formatPercent(0.0134693878), '1.35%');
  assert.equal(formatPercent(0.3242857143), '32.4%');
  assert.equal(formatPercent(1), '100%');
});

test('the assistant is listed, searchable and uses its own cover art', () => {
  const game = GAMES.find((item) => item.id === 'texas-holdem');

  assert.ok(game);
  assert.equal(game.title, '德州扑克助手');
  assert.equal(game.route, '#/game/texas-holdem');
  assert.deepEqual(game.cover, { left: '♠', right: '♥', top: '32', mark: 'A' });
  assert.equal(gameMatchesQuery(game, '德扑'), true);
  assert.equal(gameMatchesQuery(game, '胜率'), true);
  assert.equal(gameMatchesQuery(game, '听牌'), true);
  assert.equal(gameMatchesQuery(game, 'poker'), true);
  assert.deepEqual(
    filterGames(GAMES, '德州').map((item) => item.id),
    ['texas-holdem'],
  );
});

test('display copy uses the computed values and includes all river events', () => {
  assert.equal(QUICK_STATS.length, 4);
  assert.equal(RIVER_ROWS.length, 4);
  assert.ok(QUICK_STATS.every((stat) => stat.value.endsWith('%')));
  assert.ok(RIVER_ROWS.every((row) => row.value.endsWith('%')));
  assert.equal(RIVER_ROWS[0].value, '48.7%');
  assert.equal(RIVER_ROWS[1].value, '4.67%');
});
