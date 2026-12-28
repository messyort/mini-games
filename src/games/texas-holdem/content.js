import {
  POCKET_PAIR_FLOP,
  RIVER,
  STARTING_HAND,
  SUITED_FLOP_FLUSH,
  UNPAIRED_FLOP,
  formatPercent,
} from './odds.js';

export const QUICK_STATS = Object.freeze([
  Object.freeze({
    id: 'unpaired-pair',
    eyebrow: '非对子底牌',
    value: formatPercent(UNPAIRED_FLOP.atLeastOnePair),
    title: '翻牌至少一张底牌配对',
    note: '含两对、三条等更好牌型',
  }),
  Object.freeze({
    id: 'pair-set-flop',
    eyebrow: '口袋对子',
    value: formatPercent(POCKET_PAIR_FLOP.setOrBetter),
    title: '翻牌中暗三条或更好',
    note: 'set or better',
  }),
  Object.freeze({
    id: 'pair-set-river',
    eyebrow: '口袋对子',
    value: formatPercent(RIVER.pocketPairSetOrBetter),
    title: '到河牌中暗三条或更好',
    note: '五张公共牌全部发完',
  }),
  Object.freeze({
    id: 'suited-flush-river',
    eyebrow: '同花底牌',
    value: formatPercent(RIVER.suitedFlush),
    title: '到河牌成同花',
    note: '含同花顺',
  }),
]);

export const STARTING_HAND_COPY = Object.freeze({
  pocketPair: formatPercent(STARTING_HAND.pocketPair),
  suited: formatPercent(STARTING_HAND.suited),
});

export const UNPAIRED_FLOP_ROWS = Object.freeze([
  Object.freeze({
    label: '至少一张底牌配对',
    hint: '含两对、三条等',
    value: formatPercent(UNPAIRED_FLOP.atLeastOnePair),
  }),
  Object.freeze({
    label: '两对',
    value: formatPercent(UNPAIRED_FLOP.twoPair),
  }),
  Object.freeze({
    label: '明三条',
    hint: 'trips',
    value: formatPercent(UNPAIRED_FLOP.trips),
  }),
  Object.freeze({
    label: '葫芦',
    value: formatPercent(UNPAIRED_FLOP.fullHouse),
  }),
  Object.freeze({
    label: '四条',
    value: formatPercent(UNPAIRED_FLOP.quads),
  }),
]);

export const POCKET_PAIR_FLOP_ROWS = Object.freeze([
  Object.freeze({
    label: '暗三条或更好',
    hint: 'set or better',
    value: formatPercent(POCKET_PAIR_FLOP.setOrBetter),
  }),
  Object.freeze({
    label: '恰好暗三条',
    hint: 'set',
    value: formatPercent(POCKET_PAIR_FLOP.set),
  }),
  Object.freeze({
    label: '葫芦',
    value: formatPercent(POCKET_PAIR_FLOP.fullHouse),
  }),
  Object.freeze({
    label: '四条',
    value: formatPercent(POCKET_PAIR_FLOP.quads),
  }),
]);

export const SUITED_FLOP_COPY = formatPercent(SUITED_FLOP_FLUSH);

export const RIVER_ROWS = Object.freeze([
  Object.freeze({
    label: '非对子底牌：至少一张底牌配对',
    hint: '含两对、三条等',
    value: formatPercent(RIVER.unpairedAtLeastOnePair),
  }),
  Object.freeze({
    label: '非对子底牌：三条或更好',
    hint: '任一底牌点数出现至少两张',
    value: formatPercent(RIVER.unpairedTripsOrBetter),
  }),
  Object.freeze({
    label: '口袋对子：暗三条或更好',
    hint: 'set or better',
    value: formatPercent(RIVER.pocketPairSetOrBetter),
  }),
  Object.freeze({
    label: '同花底牌：成同花',
    hint: '含同花顺',
    value: formatPercent(RIVER.suitedFlush),
  }),
]);

export const OUTS_PRESETS = Object.freeze([
  Object.freeze({ outs: 4, label: '卡顺', name: '卡顺听牌' }),
  Object.freeze({ outs: 6, label: '双高牌', name: '两张高牌' }),
  Object.freeze({ outs: 8, label: '两头顺', name: '两头顺听牌' }),
  Object.freeze({ outs: 9, label: '听花', name: '同花听牌' }),
  Object.freeze({ outs: 15, label: '花顺双抽', name: '同花加两头顺' }),
]);

export const METHOD_NOTES = Object.freeze([
  '默认使用标准 52 张牌，已知 2 张底牌，其余 50 张等概率发出；不考虑对手、弃牌或行动。',
  '“翻牌”指 3 张公共牌；“到河牌”指 5 张公共牌全部发完。',
  '“至少一张底牌配对”是宽口径，包含两对、三条等更好牌型，所以会略高于只看一对的数字。',
  '明三条（trips）是一张底牌配公共牌对子；暗三条（set）是口袋对子配一张同点数公共牌。',
  '“暗三条或更好”包含葫芦和四条；“同花”包含同花顺。',
  '听牌概率用精确超几何概率：至少中一张补牌 = 1 − C(未现牌 − 补牌数, 发牌数) / C(未现牌, 发牌数)。',
  '听牌概率不使用 4/2 法则的近似值，补牌数应只计算净补牌。',
  '以上数字按统一组合口径重算；其他资料因统计范围不同，可能略有差异。',
  '1v1 区域固定双方各两张底牌，枚举全部 C(48, 5) 种公共牌；主胜率按平局各算一半，具体花色会让结果略有变化。',
]);

export const SOURCES = Object.freeze([
  Object.freeze({
    id: 'wizard-of-odds',
    title: 'Poker Probabilities',
    publisher: 'Wizard of Odds',
    url: 'https://wizardofodds.com/games/poker/',
    note: '七张牌最终牌型分布与常见扑克概率。',
  }),
  Object.freeze({
    id: 'alspach-overcards',
    title: 'Overcards: Part I',
    publisher: 'Brian Alspach',
    url: 'http://people.math.sfu.ca/~alspach/mag20/',
    note: '口袋对子在翻牌与到河牌被高牌盖帽的概率。',
  }),
  Object.freeze({
    id: 'upswing-flop-odds',
    title: 'Odds of Flopping Poker Hands',
    publisher: 'Upswing Poker',
    url: 'https://upswingpokerespanol.com/cuales-son-las-probabilidades-de-flopear-cada-mano-de-poker/',
    note: '翻牌成牌概率的常见口径；本页按统一定义重新计算。',
  }),
  Object.freeze({
    id: 'rankmyhand-preflop',
    title: 'Preflop Matchups',
    publisher: 'RankMyHand',
    url: 'https://www.rankmyhand.com/learn/preflop-matchups',
    note: '翻牌前单挑胜率与平局统计的参考资料；具体花色会改变结果。',
  }),
]);

export const SOURCE_CHECKED_AT = '2026-12-28';

export const PAGE_COPY = Object.freeze({
  tagline: '规则、Open、概率、1v1，一页查清。',
  scope:
    'Open 范围来自本地快照；速查区算成牌与听牌概率；1v1 区域比较翻牌前权益胜率。',
  disclaimer:
    '概率描述的是长期频率，不代表下一手会发生什么。仅供概率学习与理性娱乐，不构成投注建议。',
});
