/**
 * The single source of truth for the games shelf and its search index.
 * Add a game here after adding its view.
 */
export const GAMES = Object.freeze([
  Object.freeze({
    id: 'mama-mia',
    title: '妈妈咪呀',
    index: '01',
    category: 'PARTY',
    description: '126 张牌，抽一张，照着牌名和内容来。',
    tags: ['聚会', '126 张牌'],
    keywords: ['mama mia', 'mamma mia', '纸牌', '派对', '酒桌', '互动', '卡牌'],
    route: '#/game/mama-mia',
    cover: Object.freeze({ left: 'G', right: 'B', top: '126', mark: 'M' }),
  }),
  Object.freeze({
    id: 'texas-holdem',
    title: '德州扑克助手',
    index: '02',
    category: 'TOOL',
    description: '成牌概率、盖帽概率和听牌计算，一页查清。',
    tags: ['概率', '德扑'],
    keywords: [
      'texas holdem',
      'holdem',
      'poker',
      'odds',
      '德州',
      '德扑',
      '德州扑克',
      '胜率',
      '成牌',
      '成牌率',
      '听牌',
      '补牌',
      'set',
      '暗三条',
      '盖帽',
    ],
    route: '#/game/texas-holdem',
    cover: Object.freeze({ left: '♠', right: '♥', top: '32', mark: 'A' }),
  }),
]);
