import { RANKS } from './odds.js';

export const SUITS = Object.freeze([
  Object.freeze({ code: 's', symbol: '♠', name: '黑桃', red: false }),
  Object.freeze({ code: 'h', symbol: '♥', name: '红桃', red: true }),
  Object.freeze({ code: 'd', symbol: '♦', name: '方块', red: true }),
  Object.freeze({ code: 'c', symbol: '♣', name: '梅花', red: false }),
]);

export function displayRank(rank) {
  return rank === 'T' ? '10' : rank;
}

const cards = [];

for (let rankIndex = 0; rankIndex < RANKS.length; rankIndex += 1) {
  const rank = RANKS[rankIndex];

  for (let suitIndex = 0; suitIndex < SUITS.length; suitIndex += 1) {
    const suit = SUITS[suitIndex];
    cards.push(
      Object.freeze({
        id: rankIndex * 4 + suitIndex,
        rank,
        rankIndex,
        suit: suit.code,
        suitSymbol: suit.symbol,
        suitName: suit.name,
        red: suit.red,
        code: `${rank}${suit.code}`,
        label: `${displayRank(rank)}${suit.symbol}`,
      }),
    );
  }
}

export const CARDS = Object.freeze(cards);

/** Rank-first order that is easy to scan in the 52-card picker. */
export const PICKER_CARDS = Object.freeze(
  [...CARDS].sort((left, right) =>
    right.rankIndex - left.rankIndex || left.id - right.id,
  ),
);

/**
 * Parse shorthand such as "As", "Kh", "Td" or "2c".
 *
 * @param {string} code
 */
export function parseCard(code) {
  const raw = String(code).trim();
  const rankIndex = RANKS.indexOf(raw.charAt(0).toUpperCase());
  const suitIndex = SUITS.findIndex(
    (suit) => suit.code === raw.charAt(1).toLowerCase(),
  );

  if (raw.length !== 2 || rankIndex < 0 || suitIndex < 0) {
    throw new Error(`Unknown card code: ${code}`);
  }

  return rankIndex * 4 + suitIndex;
}

/**
 * @param {number} cardId
 */
export function getCard(cardId) {
  return CARDS[cardId];
}

/**
 * @param {number[]} holeCardIds
 */
export function describeHolding(holeCardIds) {
  const [firstId, secondId] = holeCardIds;
  const first = CARDS[firstId];
  const second = CARDS[secondId];

  if (!first || !second) return '—';
  if (first.rank === second.rank) return `${first.rank}${first.rank}`;

  const high = first.rankIndex > second.rankIndex ? first : second;
  const low = high === first ? second : first;
  const suited = high.suit === low.suit ? 's' : 'o';

  return `${high.rank}${low.rank}${suited}`;
}

export const SHOWDOWN = Object.freeze({
  HIGH_CARD: 0,
  PAIR: 1,
  TWO_PAIR: 2,
  THREE_OF_A_KIND: 3,
  STRAIGHT: 4,
  FLUSH: 5,
  FULL_HOUSE: 6,
  FOUR_OF_A_KIND: 7,
  STRAIGHT_FLUSH: 8,
});

const POPCOUNT = new Uint8Array(1 << 13);
const STRAIGHT_HIGH = new Int8Array(1 << 13).fill(-1);
const TOP5 = new Uint32Array(1 << 13);
const TOP3 = new Uint16Array(1 << 13);
const TOP2 = new Uint8Array(1 << 13);
const TOP1 = new Uint8Array(1 << 13);

for (let mask = 0; mask < 1 << 13; mask += 1) {
  POPCOUNT[mask] = POPCOUNT[mask >> 1] + (mask & 1);

  let top5 = 0;
  let top3 = 0;
  let top2 = 0;
  let top1 = 0;
  let seen = 0;

  for (let rank = 12; rank >= 0; rank -= 1) {
    if ((mask & (1 << rank)) === 0) continue;

    if (seen < 5) top5 = (top5 << 4) | rank;
    if (seen < 3) top3 = (top3 << 4) | rank;
    if (seen < 2) top2 = (top2 << 4) | rank;
    if (seen < 1) top1 = rank;
    seen += 1;
  }

  TOP5[mask] = top5;
  TOP3[mask] = top3;
  TOP2[mask] = top2;
  TOP1[mask] = top1;

  let straightHigh = -1;

  for (let high = 12; high >= 4; high -= 1) {
    if (((mask >> (high - 4)) & 31) === 31) {
      straightHigh = high;
      break;
    }
  }

  if (straightHigh === -1 && (mask & 0x100f) === 0x100f) {
    straightHigh = 3;
  }

  STRAIGHT_HIGH[mask] = straightHigh;
}

const rankCounts = new Uint8Array(13);
const suitMasks = new Uint16Array(4);

/**
 * Score a seven-card hand. Higher scores beat lower scores. The score packs
 * the category above five tie-break nibbles (both compared as integers).
 *
 * @param {ArrayLike<number>} cardIds
 */
function scoreSeven(cardIds) {
  rankCounts.fill(0);
  suitMasks[0] = 0;
  suitMasks[1] = 0;
  suitMasks[2] = 0;
  suitMasks[3] = 0;

  let rankMask = 0;

  for (let index = 0; index < 7; index += 1) {
    const cardId = cardIds[index];
    const rank = cardId >> 2;
    const suit = cardId & 3;

    rankCounts[rank] += 1;
    rankMask |= 1 << rank;
    suitMasks[suit] |= 1 << rank;
  }

  let flushSuit = -1;

  for (let suit = 0; suit < 4; suit += 1) {
    if (POPCOUNT[suitMasks[suit]] >= 5) {
      flushSuit = suit;
      break;
    }
  }

  if (flushSuit >= 0) {
    const straightFlush = STRAIGHT_HIGH[suitMasks[flushSuit]];
    if (straightFlush >= 0) {
      return (SHOWDOWN.STRAIGHT_FLUSH << 20) | (straightFlush << 16);
    }
  }

  let quad = -1;
  let trips1 = -1;
  let trips2 = -1;
  let pair1 = -1;
  let pair2 = -1;

  for (let rank = 12; rank >= 0; rank -= 1) {
    const count = rankCounts[rank];

    if (count === 4) {
      quad = rank;
    } else if (count === 3) {
      if (trips1 < 0) trips1 = rank;
      else if (trips2 < 0) trips2 = rank;
    } else if (count === 2) {
      if (pair1 < 0) pair1 = rank;
      else if (pair2 < 0) pair2 = rank;
    }
  }

  if (quad >= 0) {
    const kicker = TOP1[rankMask & ~(1 << quad)];
    return (SHOWDOWN.FOUR_OF_A_KIND << 20) | (quad << 16) | (kicker << 12);
  }

  if (trips1 >= 0 && (pair1 >= 0 || trips2 >= 0)) {
    const pairRank = pair1 > trips2 ? pair1 : trips2;
    return (SHOWDOWN.FULL_HOUSE << 20) | (trips1 << 16) | (pairRank << 12);
  }

  if (flushSuit >= 0) {
    return (SHOWDOWN.FLUSH << 20) | TOP5[suitMasks[flushSuit]];
  }

  const straight = STRAIGHT_HIGH[rankMask];
  if (straight >= 0) {
    return (SHOWDOWN.STRAIGHT << 20) | (straight << 16);
  }

  if (trips1 >= 0) {
    const kickers = TOP2[rankMask & ~(1 << trips1)];
    return (SHOWDOWN.THREE_OF_A_KIND << 20) | (trips1 << 16) | (kickers << 8);
  }

  if (pair2 >= 0) {
    const kicker = TOP1[rankMask & ~((1 << pair1) | (1 << pair2))];
    return (
      (SHOWDOWN.TWO_PAIR << 20)
      | (pair1 << 16)
      | (pair2 << 12)
      | (kicker << 8)
    );
  }

  if (pair1 >= 0) {
    const kickers = TOP3[rankMask & ~(1 << pair1)];
    return (SHOWDOWN.PAIR << 20) | (pair1 << 16) | (kickers << 4);
  }

  return TOP5[rankMask];
}

/**
 * Validate and score a seven-card hand.
 *
 * @param {number[]} cardIds
 */
export function evaluateSeven(cardIds) {
  if (!cardIds || cardIds.length !== 7) {
    throw new Error('evaluateSeven expects exactly seven cards');
  }

  for (const cardId of cardIds) {
    if (!Number.isInteger(cardId) || cardId < 0 || cardId >= 52) {
      throw new Error(`Invalid card id: ${cardId}`);
    }
  }

  return scoreSeven(cardIds);
}

/**
 * Showdown category from a score returned by evaluateSeven.
 *
 * @param {number} score
 */
export function handCategory(score) {
  return score >>> 20;
}

/**
 * Exact preflop heads-up equity by enumerating all C(48, 5) boards.
 * Ties count as half a win for each player.
 *
 * @param {number[]} holeA
 * @param {number[]} holeB
 */
export function headsUpEquity(holeA, holeB) {
  if (!Array.isArray(holeA) || !Array.isArray(holeB) || holeA.length !== 2 || holeB.length !== 2) {
    throw new Error('Each player needs exactly two cards');
  }

  const used = new Set([...holeA, ...holeB]);

  if (
    used.size !== 4
    || [...used].some((cardId) => !Number.isInteger(cardId) || cardId < 0 || cardId >= 52)
  ) {
    throw new Error('Players must hold four distinct cards');
  }

  const deck = new Uint8Array(48);
  let deckIndex = 0;

  for (let cardId = 0; cardId < 52; cardId += 1) {
    if (!used.has(cardId)) {
      deck[deckIndex] = cardId;
      deckIndex += 1;
    }
  }

  const cardsA = new Uint8Array(7);
  const cardsB = new Uint8Array(7);
  cardsA[0] = holeA[0];
  cardsA[1] = holeA[1];
  cardsB[0] = holeB[0];
  cardsB[1] = holeB[1];

  let winsA = 0;
  let winsB = 0;
  let ties = 0;

  for (let first = 0; first < 48; first += 1) {
    cardsA[2] = deck[first];
    cardsB[2] = deck[first];

    for (let second = first + 1; second < 48; second += 1) {
      cardsA[3] = deck[second];
      cardsB[3] = deck[second];

      for (let third = second + 1; third < 48; third += 1) {
        cardsA[4] = deck[third];
        cardsB[4] = deck[third];

        for (let fourth = third + 1; fourth < 48; fourth += 1) {
          cardsA[5] = deck[fourth];
          cardsB[5] = deck[fourth];

          for (let fifth = fourth + 1; fifth < 48; fifth += 1) {
            cardsA[6] = deck[fifth];
            cardsB[6] = deck[fifth];

            const scoreA = scoreSeven(cardsA);
            const scoreB = scoreSeven(cardsB);

            if (scoreA > scoreB) winsA += 1;
            else if (scoreB > scoreA) winsB += 1;
            else ties += 1;
          }
        }
      }
    }
  }

  const total = winsA + winsB + ties;
  const equityA = (winsA + ties / 2) / total;

  return {
    total,
    winsA,
    winsB,
    ties,
    winA: winsA / total,
    winB: winsB / total,
    tie: ties / total,
    equityA,
    equityB: 1 - equityA,
  };
}

export const DUEL_PRESETS = Object.freeze([
  Object.freeze({
    id: 'aa-kk',
    label: 'AA vs KK',
    holeA: Object.freeze([parseCard('As'), parseCard('Ah')]),
    holeB: Object.freeze([parseCard('Ks'), parseCard('Kh')]),
  }),
  Object.freeze({
    id: 'aks-qq',
    label: 'AKs vs QQ',
    holeA: Object.freeze([parseCard('As'), parseCard('Ks')]),
    holeB: Object.freeze([parseCard('Qh'), parseCard('Qd')]),
  }),
  Object.freeze({
    id: '72o-aa',
    label: '72o vs AA',
    holeA: Object.freeze([parseCard('7c'), parseCard('2d')]),
    holeB: Object.freeze([parseCard('As'), parseCard('Ah')]),
  }),
]);

export const DEFAULT_DUEL = Object.freeze({
  holeA: DUEL_PRESETS[0].holeA,
  holeB: DUEL_PRESETS[0].holeB,
});
