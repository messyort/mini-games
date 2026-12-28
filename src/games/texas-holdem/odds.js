export const RANKS = Object.freeze([
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  'T',
  'J',
  'Q',
  'K',
  'A',
]);

export const PAIR_RANKS = Object.freeze([14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);

export const STARTING_HAND = Object.freeze({
  pocketPair: 3 / 51,
  suited: 12 / 51,
});

/**
 * Number of ways to choose k cards from n cards. The values used by this
 * project stay well below Number.MAX_SAFE_INTEGER.
 *
 * @param {number} n
 * @param {number} k
 */
export function combinations(n, k) {
  if (!Number.isInteger(n) || !Number.isInteger(k)) return 0;
  if (k < 0 || k > n || n < 0) return 0;
  if (k === 0 || k === n) return 1;

  const size = Math.min(k, n - k);
  let result = 1;

  for (let index = 1; index <= size; index += 1) {
    result = (result * (n - size + index)) / index;
  }

  return Math.round(result);
}

const flopTotal = combinations(50, 3);
const riverTotal = combinations(50, 5);

/**
 * Two unpaired hole cards (for example A-K). On the flop the relevant counts
 * are based on the 19,600 possible flops from the remaining 50 cards.
 */
export const UNPAIRED_FLOP = Object.freeze({
  /**
   * At least one of the two hole-card ranks appears on the flop. This is the
   * usual "hit a pair" figure and includes two pair, trips, a full house and
   * quads. It can also overlap with a flush when both hole cards are suited.
   */
  atLeastOnePair: 1 - combinations(44, 3) / flopTotal,
  /** Both hole cards pair: one card of each rank plus one unrelated card. */
  twoPair: (3 * 3 * 44) / flopTotal,
  /** Trips: two more cards of one hole-card rank plus one unrelated card. */
  trips: (2 * combinations(3, 2) * 44) / flopTotal,
  /** Full house: two more of one hole rank and one of the other. */
  fullHouse: (2 * combinations(3, 2) * 3) / flopTotal,
  /** Quads: all three remaining cards of one hole-card rank. */
  quads: 2 / flopTotal,
});

/**
 * A pocket pair (for example Q-Q). "Set or better" means at least one of the
 * two remaining cards of that rank appears on the flop.
 */
export const POCKET_PAIR_FLOP = Object.freeze({
  setOrBetter: 1 - combinations(48, 3) / flopTotal,
  /** Exactly one matching card and two cards of different unrelated ranks. */
  set: (2 * combinations(12, 2) * 16) / flopTotal,
  /** One matching card plus a pair of another rank. */
  fullHouse: (2 * 12 * 6) / flopTotal,
  /** Both remaining cards of the pair's rank, plus any other card. */
  quads: (combinations(2, 2) * 48) / flopTotal,
});

/** Suited hole cards making a flush on the flop (straight flushes included). */
export const SUITED_FLOP_FLUSH = combinations(11, 3) / flopTotal;

/**
 * Probabilities after all five community cards have been dealt. These use
 * the 50 unseen cards before the board starts.
 */
export const RIVER = Object.freeze({
  /** At least one of two unpaired hole-card ranks appears on the board. */
  unpairedAtLeastOnePair: 1 - combinations(44, 5) / riverTotal,
  /**
   * At least two cards of either unpaired hole-card rank appear in five board
   * cards, giving trips or better with one of those ranks.
   */
  unpairedTripsOrBetter:
    1
    - (
      combinations(44, 5)
      + 2 * combinations(3, 1) * combinations(44, 4)
      + combinations(3, 1) * combinations(3, 1) * combinations(44, 3)
    )
      / riverTotal,
  /** At least one of the two remaining pocket-pair cards appears. */
  pocketPairSetOrBetter: 1 - combinations(48, 5) / riverTotal,
  /** Suited hole cards making a flush (straight flushes included). */
  suitedFlush:
    (
      combinations(11, 3) * combinations(39, 2)
      + combinations(11, 4) * combinations(39, 1)
      + combinations(11, 5)
    )
      / riverTotal,
});

/**
 * Probability that at least one overcard (a card higher than the pocket pair)
 * appears in the given number of community cards.
 *
 * @param {number} pairRank 2 through 14, where 14 is an ace.
 * @param {number} boardCards 0 through 5.
 */
export function overcardChance(pairRank, boardCards) {
  if (!Number.isInteger(pairRank) || pairRank < 2 || pairRank > 14) {
    throw new RangeError('pairRank must be an integer from 2 to 14');
  }
  if (!Number.isInteger(boardCards) || boardCards < 0 || boardCards > 5) {
    throw new RangeError('boardCards must be an integer from 0 to 5');
  }

  const higherCards = (14 - pairRank) * 4;
  if (boardCards === 0) return 0;

  return 1 - combinations(50 - higherCards, boardCards) / combinations(50, boardCards);
}

/**
 * Ranks above a pocket pair, in ascending order.
 *
 * @param {number} pairRank
 * @returns {string[]}
 */
export function higherRanks(pairRank) {
  return RANKS.slice(pairRank - 1);
}

/**
 * E.g. 12 -> "QQ", 14 -> "AA".
 *
 * @param {number} pairRank
 */
export function pairLabel(pairRank) {
  const rank = RANKS[pairRank - 2] ?? '';
  return `${rank}${rank}`;
}

/**
 * Probability of hitting at least one out in the next cards. This is the
 * exact hypergeometric result, not the rule of 4 and 2.
 *
 * @param {number} outs
 * @param {number} cardsToCome
 * @param {number} unseenCards
 */
export function outsChance(outs, cardsToCome, unseenCards) {
  if (
    !Number.isInteger(outs)
    || !Number.isInteger(cardsToCome)
    || !Number.isInteger(unseenCards)
    || cardsToCome < 0
    || unseenCards < 0
    || cardsToCome > unseenCards
  ) {
    return 0;
  }

  const safeOuts = Math.min(Math.max(0, outs), unseenCards);
  if (cardsToCome === 0 || safeOuts === 0) return 0;

  return 1 - combinations(unseenCards - safeOuts, cardsToCome) / combinations(unseenCards, cardsToCome);
}

export const OUTS_STREETS = Object.freeze({
  flop: Object.freeze({ unseen: 47, cardsToCome: 2 }),
  turn: Object.freeze({ unseen: 46, cardsToCome: 1 }),
});

export const SEVEN_CARD_TOTAL = 133_784_560;

/**
 * Final five-card hand category from any seven cards. These are combinatorial
 * counts (not probabilities against a particular opponent), and include the
 * royal flush inside the straight-flush category.
 */
export const SEVEN_CARD_HANDS = Object.freeze([
  { id: 'straightFlush', label: '同花顺', count: 41_584 },
  { id: 'fourOfAKind', label: '四条', count: 224_848 },
  { id: 'fullHouse', label: '葫芦', count: 3_473_184 },
  { id: 'flush', label: '同花', count: 4_047_644 },
  { id: 'straight', label: '顺子', count: 6_180_020 },
  { id: 'threeOfAKind', label: '三条', count: 6_461_620 },
  { id: 'twoPair', label: '两对', count: 31_433_400 },
  { id: 'onePair', label: '一对', count: 58_627_800 },
  { id: 'highCard', label: '高牌', count: 23_294_460 },
].map((hand) =>
  Object.freeze({
    ...hand,
    probability: hand.count / SEVEN_CARD_TOTAL,
  }),
));

/**
 * Format a probability for display. Larger values keep one decimal; values
 * below ten percent keep two so that rare events do not collapse to 0.0%.
 *
 * @param {number} probability
 */
export function formatPercent(probability) {
  if (!Number.isFinite(probability) || probability <= 0) return '0%';

  const percent = probability * 100;
  const decimals = percent >= 10 ? 1 : 2;
  const formatted = percent.toFixed(decimals);

  return `${Number(formatted)}%`;
}
