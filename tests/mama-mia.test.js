import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GROUP_CARD_COUNTS,
  GROUP_IDS,
  createDefaultGroupConfig,
} from '../src/games/mama-mia/config.js';
import { CARD_DEFINITIONS, CARD_GROUPS, DECK_NOTICE } from '../src/games/mama-mia/content.js';
import { createDeck, shuffleDeck } from '../src/games/mama-mia/deck.js';
import {
  activeRemaining,
  createSession,
  drawCard,
  isExhausted,
  remainingByGroup,
  resetSession,
  setSessionConfig,
  totalRemaining,
} from '../src/games/mama-mia/session.js';

function seededRng(seed = 123456789) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function configFor(enabledGroups, weightOverrides = {}) {
  const defaults = createDefaultGroupConfig();
  return {
    enabled: Object.fromEntries(GROUP_IDS.map((id) => [id, enabledGroups.includes(id)])),
    weights: { ...defaults.weights, ...weightOverrides },
  };
}

test('the deck contains 126 titled cards in five groups', () => {
  const deck = createDeck();

  assert.equal(deck.length, 126);
  assert.deepEqual(GROUP_CARD_COUNTS, { G: 15, H: 19, B: 32, C: 30, D: 30 });
  assert.equal(new Set(deck.map((card) => card.id)).size, 126);
  assert.equal(
    deck.every((card) => CARD_GROUPS[card.group] && card.title.trim() && card.content.trim()),
    true,
  );
  assert.equal(deck.find((card) => card.id === 'G15').title, '妈妈咪吖');
  assert.equal(deck.find((card) => card.id === 'D30').title, '十秒挑战');
  assert.match(deck[0].id, /^[GHBCD]\d{2}$/);
  assert.match(DECK_NOTICE, /适量/);
  assert.match(DECK_NOTICE, /成年人/);
  assert.equal(CARD_DEFINITIONS.length, 126);
});

test('shuffleDeck returns a permutation without mutating its input', () => {
  const cards = [1, 2, 3, 4, 5, 6, 7, 8];
  const first = shuffleDeck(cards, seededRng(11));
  const second = shuffleDeck(cards, seededRng(11));

  assert.deepEqual(first, second);
  assert.deepEqual([...first].sort((a, b) => a - b), cards);
  assert.notDeepEqual(first, cards);
  assert.deepEqual(cards, [1, 2, 3, 4, 5, 6, 7, 8]);
});

test('a session can draw all 126 cards without repeating one, then reports exhaustion', () => {
  const session = createSession({ rng: seededRng(2026) });
  const groupRng = seededRng(99);
  const drawnIds = [];

  assert.equal(session.total, 126);
  assert.equal(activeRemaining(session), 126);
  assert.equal(totalRemaining(session), 126);
  assert.deepEqual(remainingByGroup(session), { ...GROUP_CARD_COUNTS });
  assert.equal(isExhausted(session), false);

  for (let index = 0; index < 126; index += 1) {
    const card = drawCard(session, { rng: groupRng });
    assert.ok(card);
    drawnIds.push(card.id);
    assert.equal(session.current, card);
  }

  assert.equal(new Set(drawnIds).size, 126);
  assert.equal(activeRemaining(session), 0);
  assert.equal(totalRemaining(session), 0);
  assert.equal(session.drawn, 126);
  assert.equal(isExhausted(session), true);
  assert.equal(drawCard(session), null);
});

test('each draw selects a weighted group and skips groups that are empty', () => {
  const session = createSession({
    config: configFor(['G', 'H'], { G: 1, H: 1 }),
    rng: seededRng(1),
  });

  assert.equal(drawCard(session, { rng: () => 0 }).group, 'G');
  assert.equal(drawCard(session, { rng: () => 0.999 }).group, 'H');

  for (let index = 0; index < 14; index += 1) {
    assert.equal(drawCard(session, { rng: () => 0 }).group, 'G');
  }

  assert.equal(remainingByGroup(session).G, 0);
  assert.equal(drawCard(session, { rng: () => 0 }).group, 'H');
});

test('disabled groups stay in the deck until re-enabled, and empty active groups stop drawing', () => {
  const session = createSession({
    config: configFor(['B'], { B: 100 }),
    rng: seededRng(2),
  });

  assert.equal(activeRemaining(session), 32);
  assert.equal(totalRemaining(session), 126);

  for (let index = 0; index < 32; index += 1) {
    assert.equal(drawCard(session, { rng: () => 0 }).group, 'B');
  }

  assert.equal(activeRemaining(session), 0);
  assert.equal(totalRemaining(session), 94);
  assert.equal(isExhausted(session), false);
  assert.equal(drawCard(session), null);

  setSessionConfig(session, configFor(['B', 'G'], { B: 1, G: 1 }));

  assert.equal(activeRemaining(session), 15);
  assert.equal(drawCard(session, { rng: () => 0 }).group, 'G');
});

test('resetting restores every group while preserving the configuration', () => {
  const session = createSession({
    config: configFor(['G', 'H'], { G: 30, H: 70 }),
    rng: seededRng(3),
  });

  drawCard(session, { rng: () => 0 });
  drawCard(session, { rng: () => 0.999 });

  resetSession(session, { rng: seededRng(4) });

  assert.deepEqual(remainingByGroup(session), { ...GROUP_CARD_COUNTS });
  assert.equal(session.drawn, 0);
  assert.equal(session.current, null);
  assert.equal(session.config.enabled.G, true);
  assert.equal(session.config.enabled.B, false);
  assert.equal(session.config.weights.G, 30);
  assert.equal(session.config.weights.H, 70);
});

test('a configuration with no weighted group is rejected', () => {
  const emptyConfig = {
    enabled: Object.fromEntries(GROUP_IDS.map((id) => [id, false])),
    weights: Object.fromEntries(GROUP_IDS.map((id) => [id, 0])),
  };

  assert.throws(() => createSession({ config: emptyConfig }), RangeError);

  const session = createSession();
  assert.throws(() => setSessionConfig(session, emptyConfig), RangeError);
});
