import test from 'node:test';
import assert from 'node:assert/strict';

import { GAMES } from '../src/games/catalog.js';
import {
  BETTING_ACTIONS,
  HAND_RANKINGS,
  RULES_STEPS,
  RULES_TIPS,
} from '../src/games/texas-holdem/rules.js';
import { gameMatchesQuery } from '../src/lib/search.js';

test('a hand is explained as five ordered streets', () => {
  assert.equal(RULES_STEPS.length, 5);
  assert.deepEqual(
    RULES_STEPS.map((step) => step.step),
    ['01', '02', '03', '04', '05'],
  );
  assert.deepEqual(
    RULES_STEPS.map((step) => step.title),
    ['盲注与发牌', '翻牌前下注', '翻牌', '转牌', '河牌'],
  );
  assert.ok(RULES_STEPS.every((step) => step.copy.trim().length > 0));
  assert.match(RULES_STEPS[0].copy, /单挑时庄家本人下小盲/);
  assert.match(RULES_STEPS[2].copy, /3 张公共牌/);
});

test('hand rankings run from strongest to weakest and use five-card examples', () => {
  assert.deepEqual(
    HAND_RANKINGS.map((ranking) => ranking.name),
    ['同花顺', '四条', '葫芦', '同花', '顺子', '三条', '两对', '一对', '高牌'],
  );
  assert.equal(new Set(HAND_RANKINGS.map((ranking) => ranking.id)).size, 9);
  assert.ok(HAND_RANKINGS.every((ranking) => ranking.pattern.trim().length > 0));
  assert.ok(
    HAND_RANKINGS.every((ranking) => ranking.example.trim().split(/\s+/).length === 5),
  );
  assert.match(HAND_RANKINGS[0].note, /皇家同花顺/);
  assert.match(HAND_RANKINGS[4].note, /A-2-3-4-5/);
});

test('betting actions and reminder notes are complete', () => {
  assert.deepEqual(
    BETTING_ACTIONS.map((action) => action.name),
    ['过牌', '下注', '跟注', '加注', '弃牌', '全下'],
  );
  assert.ok(BETTING_ACTIONS.every((action) => action.copy.trim().length > 0));
  assert.equal(RULES_TIPS.length, 7);
  assert.ok(RULES_TIPS.every((tip) => tip.trim().length > 0));
  assert.ok(RULES_TIPS.some((tip) => tip.includes('平分底池')));
  assert.ok(RULES_TIPS.some((tip) => tip.includes('花色本身不分大小')));
  assert.ok(RULES_TIPS.some((tip) => tip.includes('直接赢得底池')));
});

test('the rules feature is searchable', () => {
  const game = GAMES.find((item) => item.id === 'texas-holdem');

  assert.ok(game);
  assert.equal(gameMatchesQuery(game, '规则'), true);
  assert.equal(gameMatchesQuery(game, '牌型'), true);
  assert.equal(gameMatchesQuery(game, '盲注'), true);
  assert.equal(gameMatchesQuery(game, '规则 概率'), true);
});
