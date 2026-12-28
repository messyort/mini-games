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
  }),
]);
