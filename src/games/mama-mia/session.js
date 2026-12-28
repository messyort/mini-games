import {
  GROUP_IDS,
  calculateGroupProbabilities,
  createDefaultGroupConfig,
  hasEnabledWeight,
  normalizeGroupConfig,
} from './config.js';
import { CARD_DEFINITIONS } from './content.js';
import { createDeck, shuffleDeck } from './deck.js';

function buildGroupDecks(rng) {
  const groupDecks = Object.fromEntries(GROUP_IDS.map((id) => [id, []]));

  for (const card of createDeck()) {
    groupDecks[card.group].push(card);
  }

  for (const id of GROUP_IDS) {
    groupDecks[id] = shuffleDeck(groupDecks[id], rng);
  }

  return groupDecks;
}

function validatedConfig(config) {
  const normalized = normalizeGroupConfig(config);
  if (!hasEnabledWeight(normalized)) {
    throw new RangeError('至少需要启用一个权重为 1–100 的牌组。');
  }
  return normalized;
}

/**
 * @param {{ config?: { enabled: Record<string, boolean>, weights: Record<string, number> }, rng?: () => number }} [options]
 */
export function createSession({ config = createDefaultGroupConfig(), rng = Math.random } = {}) {
  return {
    total: CARD_DEFINITIONS.length,
    groupDecks: buildGroupDecks(rng),
    current: null,
    drawn: 0,
    config: validatedConfig(config),
  };
}

export function remainingByGroup(session) {
  return Object.fromEntries(
    GROUP_IDS.map((id) => [id, session.groupDecks[id].length]),
  );
}

/** Cards that can actually be drawn under the current group configuration. */
export function activeRemaining(session) {
  const remaining = remainingByGroup(session);
  return GROUP_IDS.reduce((sum, id) => {
    const { enabled, weights } = session.config;
    return sum + (enabled[id] && weights[id] > 0 ? remaining[id] : 0);
  }, 0);
}

/** Every card not yet drawn, including cards in disabled groups. */
export function totalRemaining(session) {
  return Object.values(remainingByGroup(session)).reduce((sum, count) => sum + count, 0);
}

export function isExhausted(session) {
  return totalRemaining(session) === 0;
}

/**
 * Draw one card. A group is selected by its normalized weight first, then the
 * top card of that group's shuffled pile is removed. Each call is independent
 * and uses the configuration active at that moment.
 *
 * @param {ReturnType<typeof createSession>} session
 * @param {{ rng?: () => number }} [options]
 */
export function drawCard(session, { rng = Math.random } = {}) {
  const probabilities = calculateGroupProbabilities(
    session.config,
    remainingByGroup(session),
  );

  let roll = rng();
  let chosen = null;
  let cumulative = 0;

  for (const id of GROUP_IDS) {
    if (probabilities[id] <= 0) continue;
    cumulative += probabilities[id];
    chosen = id;
    if (roll < cumulative) break;
  }

  if (chosen === null) return null;

  const card = session.groupDecks[chosen].pop();
  session.current = card;
  session.drawn += 1;
  return card;
}

export function setSessionConfig(session, config) {
  session.config = validatedConfig(config);
  return session;
}

/**
 * Start a fresh, fully shuffled game while preserving the group configuration.
 *
 * @param {ReturnType<typeof createSession>} session
 * @param {{ rng?: () => number }} [options]
 */
export function resetSession(session, { rng = Math.random } = {}) {
  session.groupDecks = buildGroupDecks(rng);
  session.current = null;
  session.drawn = 0;
  return session;
}
