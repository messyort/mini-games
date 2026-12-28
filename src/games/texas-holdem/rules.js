export const RULES_STEPS = Object.freeze([
  Object.freeze({
    step: '01',
    title: '盲注与发牌',
    copy: '通常庄家左边下小盲，下一家下大盲；单挑时庄家本人下小盲。随后每位玩家得到 2 张底牌。',
  }),
  Object.freeze({
    step: '02',
    title: '翻牌前下注',
    copy: '从大盲左边的玩家开始行动。可以弃牌、跟注、加注或全下。',
  }),
  Object.freeze({
    step: '03',
    title: '翻牌',
    copy: '发出 3 张公共牌，所有玩家共享；再进行一轮下注。',
  }),
  Object.freeze({
    step: '04',
    title: '转牌',
    copy: '发出第 4 张公共牌，再进行一轮下注。',
  }),
  Object.freeze({
    step: '05',
    title: '河牌',
    copy: '发出第 5 张公共牌；最后一轮下注后，未弃牌的玩家摊牌比大小。',
  }),
]);

export const HAND_RANKINGS = Object.freeze([
  Object.freeze({
    id: 'straight-flush',
    name: '同花顺',
    pattern: '五张同花色且点数连续',
    example: 'A♠ K♠ Q♠ J♠ T♠',
    note: 'A 到 T 的同花顺也叫皇家同花顺。',
  }),
  Object.freeze({
    id: 'four-of-a-kind',
    name: '四条',
    pattern: '四张同点数，外加一张踢脚',
    example: '9♠ 9♥ 9♦ 9♣ K♠',
  }),
  Object.freeze({
    id: 'full-house',
    name: '葫芦',
    pattern: '三张同点数，外加一对',
    example: 'Q♠ Q♥ Q♦ 7♣ 7♦',
  }),
  Object.freeze({
    id: 'flush',
    name: '同花',
    pattern: '五张同花色，不要求连续',
    example: 'A♠ J♠ 9♠ 6♠ 2♠',
  }),
  Object.freeze({
    id: 'straight',
    name: '顺子',
    pattern: '五张点数连续',
    example: '9♠ 8♥ 7♦ 6♣ 5♠',
    note: 'A 也可以组成 A-2-3-4-5，这是最小的顺子。',
  }),
  Object.freeze({
    id: 'three-of-a-kind',
    name: '三条',
    pattern: '三张同点数，外加两张踢脚',
    example: 'K♠ K♥ K♦ Q♣ 9♦',
  }),
  Object.freeze({
    id: 'two-pair',
    name: '两对',
    pattern: '两个对子，外加一张踢脚',
    example: 'A♠ A♥ 9♦ 9♣ Q♠',
  }),
  Object.freeze({
    id: 'one-pair',
    name: '一对',
    pattern: '一个对子，外加三张踢脚',
    example: 'J♠ J♥ A♦ 8♣ 3♠',
  }),
  Object.freeze({
    id: 'high-card',
    name: '高牌',
    pattern: '没有以上的牌型',
    example: 'A♠ K♦ Q♣ J♥ 9♠',
  }),
]);

export const BETTING_ACTIONS = Object.freeze([
  Object.freeze({
    name: '过牌',
    copy: '当前无人下注时，不投入筹码并继续。',
  }),
  Object.freeze({
    name: '下注',
    copy: '当前无人下注时，主动投入筹码。',
  }),
  Object.freeze({
    name: '跟注',
    copy: '投入与当前下注额相同的筹码。',
  }),
  Object.freeze({
    name: '加注',
    copy: '在已有下注上提高金额。',
  }),
  Object.freeze({
    name: '弃牌',
    copy: '放弃这一手，已投入的筹码留在底池。',
  }),
  Object.freeze({
    name: '全下',
    copy: '投入全部剩余筹码；若有人需要跟注的金额超过你的全下额，超出部分形成边池。',
  }),
]);

export const RULES_TIPS = Object.freeze([
  '如果下注后其他人都弃牌，最后留下的玩家直接赢得底池，不需要摊牌。',
  '摊牌时，从 2 张底牌和 5 张公共牌中选出最好的 5 张；可以不用自己的底牌。',
  '牌型相同再比点数，仍相同比踢脚；完全相同时平分底池。',
  '花色本身不分大小，黑桃并不比红桃大。',
  'A 可以当作最大牌，也可以组成 A-2-3-4-5。',
  '单挑时庄家位就是小盲：翻牌前先行动，翻牌后后行动；大盲翻牌后先行动。',
  '不同牌局的盲注、最小加注和边池细则可能不同，以当场规则为准。',
]);
