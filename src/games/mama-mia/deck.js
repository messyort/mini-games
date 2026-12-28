import { CARD_DEFINITIONS } from './content.js';

/**
 * The 126 custom cards, in their canonical group order.
 * Card definitions are frozen data; the deck itself is a fresh array.
 */
export function createDeck() {
  return [...CARD_DEFINITIONS];
}

/**
 * Fisher–Yates shuffle returning a new array. The random source is injectable
 * so tests can use a deterministic sequence.
 *
 * @template T
 * @param {T[]} cards
 * @param {() => number} [rng]
 * @returns {T[]}
 */
export function shuffleDeck(cards, rng = Math.random) {
  const shuffled = [...cards];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const target = Math.floor(rng() * (index + 1));
    [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
  }

  return shuffled;
}
