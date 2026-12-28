import test from 'node:test';
import assert from 'node:assert/strict';

import { GAMES } from '../src/games/catalog.js';
import {
  CARDS,
  DEFAULT_DUEL,
  DUEL_PRESETS,
  PICKER_CARDS,
  SHOWDOWN,
  SUITS,
  describeHolding,
  evaluateSeven,
  handCategory,
  headsUpEquity,
  parseCard,
} from '../src/games/texas-holdem/duel.js';
import { gameMatchesQuery } from '../src/lib/search.js';

function cards(...codes) {
  return codes.map(parseCard);
}

function assertClose(actual, expected, epsilon = 1e-12) {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `expected ${actual} to be within ${epsilon} of ${expected}`,
  );
}

test('the deck has 52 unique cards with readable labels', () => {
  assert.equal(CARDS.length, 52);
  assert.equal(new Set(CARDS.map((card) => card.id)).size, 52);
  assert.equal(new Set(CARDS.map((card) => card.code)).size, 52);
  assert.equal(SUITS.length, 4);
  assert.equal(parseCard('As'), parseCard('as'));
  assert.equal(parseCard('Td'), parseCard('td'));
  assert.equal(CARDS[parseCard('As')].label, 'A♠');
  assert.equal(CARDS[parseCard('Td')].label, '10♦');
  assert.equal(CARDS[parseCard('Td')].red, true);
  assert.equal(CARDS[parseCard('Tc')].red, false);
  assert.deepEqual(
    PICKER_CARDS.slice(0, 4).map((card) => card.label),
    ['A♠', 'A♥', 'A♦', 'A♣'],
  );
  assert.equal(PICKER_CARDS.length, 52);
});

test('starting hands are described in standard shorthand', () => {
  assert.equal(describeHolding(cards('As', 'Ah')), 'AA');
  assert.equal(describeHolding(cards('As', 'Ks')), 'AKs');
  assert.equal(describeHolding(cards('As', 'Kd')), 'AKo');
  assert.equal(describeHolding(cards('Kd', 'As')), 'AKo');
  assert.equal(describeHolding([null, null]), '—');
});

test('seven-card hand categories are recognised in order', () => {
  const examples = [
    ['As', 'Ks', 'Qs', 'Js', 'Ts', '2h', '3d'],
    ['As', 'Ah', 'Ad', 'Ac', 'Ks', '2h', '3d'],
    ['Ks', 'Kh', 'Kd', 'Qs', 'Qh', '2s', '3d'],
    ['As', 'Ks', 'Qs', 'Js', '9s', '2h', '3d'],
    ['9s', '8d', '7c', '6h', '5s', '2c', '3d'],
    ['Ks', 'Kh', 'Kd', 'Qs', '9h', '2c', '3d'],
    ['Ks', 'Kh', 'Qs', 'Qh', '9s', '2c', '3d'],
    ['Ks', 'Kh', 'Qs', '9d', '3c', '2h', '4s'],
    ['As', 'Ks', 'Qs', 'Jd', '9c', '7h', '4s'],
  ];
  const expected = [
    SHOWDOWN.STRAIGHT_FLUSH,
    SHOWDOWN.FOUR_OF_A_KIND,
    SHOWDOWN.FULL_HOUSE,
    SHOWDOWN.FLUSH,
    SHOWDOWN.STRAIGHT,
    SHOWDOWN.THREE_OF_A_KIND,
    SHOWDOWN.TWO_PAIR,
    SHOWDOWN.PAIR,
    SHOWDOWN.HIGH_CARD,
  ];

  examples.forEach((example, index) => {
    assert.equal(
      handCategory(evaluateSeven(cards(...example))),
      expected[index],
      example.join(' '),
    );
  });
});

test('straight detection includes the wheel and six-high straights', () => {
  const wheel = evaluateSeven(cards('As', '2h', '3d', '4c', '5s', 'Kd', 'Qh'));
  const sixHigh = evaluateSeven(cards('2s', '3h', '4d', '5c', '6s', 'Kd', 'Qh'));

  assert.equal(handCategory(wheel), SHOWDOWN.STRAIGHT);
  assert.equal(handCategory(sixHigh), SHOWDOWN.STRAIGHT);
  assert.ok(sixHigh > wheel);
  assert.ok(evaluateSeven(cards('2s', '3h', '4d', '5c', '6s', '7h', '8d')) > sixHigh);
});

test('duplicate ranks are resolved into the correct made hand', () => {
  const twoTrips = evaluateSeven(cards('Ks', 'Kh', 'Kd', 'Qs', 'Qh', 'Qd', '2c'));
  const quadsAndTrips = evaluateSeven(cards('As', 'Ah', 'Ad', 'Ac', 'Ks', 'Kh', 'Kd'));
  const flushAndTwoPair = evaluateSeven(cards('As', 'Ks', 'Qs', 'Js', '9s', 'Ah', 'Kh'));

  assert.equal(handCategory(twoTrips), SHOWDOWN.FULL_HOUSE);
  assert.equal(handCategory(quadsAndTrips), SHOWDOWN.FOUR_OF_A_KIND);
  assert.equal(handCategory(flushAndTwoPair), SHOWDOWN.FLUSH);
});

test('kickers break ties inside a category', () => {
  const betterPair = evaluateSeven(cards('As', 'Ah', 'Ks', 'Qd', 'Jc', '2h', '3d'));
  const worsePair = evaluateSeven(cards('As', 'Ah', 'Ks', 'Qd', 'Tc', '2h', '3d'));
  const betterTwoPair = evaluateSeven(cards('Ks', 'Kh', 'Qs', 'Qh', 'As', '2c', '3d'));
  const worseTwoPair = evaluateSeven(cards('Ks', 'Kh', 'Qs', 'Qh', 'Js', '2c', '3d'));

  assert.equal(handCategory(betterPair), SHOWDOWN.PAIR);
  assert.ok(betterPair > worsePair);
  assert.equal(handCategory(betterTwoPair), SHOWDOWN.TWO_PAIR);
  assert.ok(betterTwoPair > worseTwoPair);
});

test('preflop heads-up equity counts every board exactly once', () => {
  const result = headsUpEquity(cards('As', 'Ah'), cards('Ks', 'Kh'));

  assert.equal(result.total, 1_712_304);
  assert.equal(result.winsA, 1_410_336);
  assert.equal(result.winsB, 292_660);
  assert.equal(result.ties, 9_308);
  assert.equal(result.winsA + result.winsB + result.ties, result.total);
  assertClose(result.equityA, 0.826366112559452);
  assertClose(result.equityB, 1 - result.equityA);
  assertClose(result.equityA + result.equityB, 1);
});

test('swapping players swaps wins and equity', () => {
  const original = headsUpEquity(cards('As', 'Ah'), cards('Ks', 'Kh'));
  const swapped = headsUpEquity(cards('Ks', 'Kh'), cards('As', 'Ah'));

  assert.equal(swapped.winsA, original.winsB);
  assert.equal(swapped.winsB, original.winsA);
  assert.equal(swapped.ties, original.ties);
  assertClose(swapped.equityA, original.equityB);
  assertClose(swapped.equityB, original.equityA);
});

test('the same pocket pair against itself is an even match', () => {
  const result = headsUpEquity(cards('As', 'Ah'), cards('Ad', 'Ac'));

  assertClose(result.equityA, 0.5);
  assertClose(result.equityB, 0.5);
  assert.ok(result.ties > 0);
});

test('invalid card selections are rejected', () => {
  assert.throws(() => headsUpEquity(cards('As', 'Ah'), cards('As', 'Kd')), /four distinct/);
  assert.throws(() => headsUpEquity(cards('As'), cards('Ks', 'Kh')), /exactly two/);
  assert.throws(() => headsUpEquity([-1, 2], [3, 4]), /four distinct/);
  assert.throws(() => parseCard('Zx'), /Unknown card/);
  assert.throws(() => evaluateSeven(cards('As', 'Ah')), /exactly seven/);
  assert.throws(
    () => evaluateSeven(cards('As', 'Ah', 'Ad', 'Ac', 'Ks', 'Kh', 'Kd').slice(0, 6)),
    /exactly seven/,
  );
});

test('the presets are valid, distinct matchups and the default is a real preset', () => {
  assert.equal(DUEL_PRESETS.length, 3);

  for (const preset of DUEL_PRESETS) {
    const all = new Set([...preset.holeA, ...preset.holeB]);
    assert.equal(all.size, 4, preset.label);
  }

  assert.deepEqual(DEFAULT_DUEL.holeA, DUEL_PRESETS[0].holeA);
  assert.deepEqual(DEFAULT_DUEL.holeB, DUEL_PRESETS[0].holeB);
});

test('the catalogue can find the duel feature by name and shorthand', () => {
  const game = GAMES.find((item) => item.id === 'texas-holdem');

  assert.ok(game);
  assert.equal(gameMatchesQuery(game, '1v1'), true);
  assert.equal(gameMatchesQuery(game, '单挑'), true);
  assert.equal(gameMatchesQuery(game, '胜率对比'), true);
  assert.equal(gameMatchesQuery(game, 'equity'), true);
});
