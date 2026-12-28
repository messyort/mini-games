import test from 'node:test';
import assert from 'node:assert/strict';

import { GAMES } from '../src/games/catalog.js';
import { filterGames, gameMatchesQuery, normalizeQuery } from '../src/lib/search.js';

test('an empty query keeps the whole catalogue', () => {
  assert.equal(filterGames(GAMES, '').length, GAMES.length);
  assert.equal(filterGames(GAMES, '   ').length, GAMES.length);
});

test('search matches title, description, tags and keywords', () => {
  const game = GAMES[0];

  assert.equal(gameMatchesQuery(game, '妈妈'), true);
  assert.equal(gameMatchesQuery(game, 'mama'), true);
  assert.equal(gameMatchesQuery(game, '聚会'), true);
  assert.equal(gameMatchesQuery(game, '126 张牌'), true);
  assert.equal(gameMatchesQuery(game, '酒桌'), true);
  assert.equal(gameMatchesQuery(game, '象棋'), false);
});

test('search normalizes width, case and surrounding whitespace', () => {
  const game = GAMES[0];

  assert.equal(normalizeQuery('  ＭＡＭＡ  '), 'mama');
  assert.equal(gameMatchesQuery(game, '  MAMA  '), true);
  assert.equal(gameMatchesQuery(game, 'mama  聚会'), true);
  assert.equal(gameMatchesQuery(game, 'mama 象棋'), false);
});

test('filterGames returns only matching entries', () => {
  const games = [
    ...GAMES,
    {
      id: 'dummy',
      title: '另一个游戏',
      description: '用来检查搜索过滤。',
      tags: ['测试'],
      keywords: [],
    },
  ];

  assert.deepEqual(
    filterGames(games, '妈妈').map((game) => game.id),
    ['mama-mia'],
  );
  assert.deepEqual(
    filterGames(games, '测试').map((game) => game.id),
    ['dummy'],
  );
});
