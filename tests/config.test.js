import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GROUP_CARD_COUNTS,
  GROUP_CONFIG_STORAGE_KEY,
  GROUP_IDS,
  calculateGroupProbabilities,
  createDefaultGroupConfig,
  hasEnabledWeight,
  loadStoredGroupConfig,
  normalizeGroupConfig,
  saveStoredGroupConfig,
} from '../src/games/mama-mia/config.js';

function allWeights(weight) {
  return Object.fromEntries(GROUP_IDS.map((id) => [id, weight]));
}

function allEnabled(enabled) {
  return Object.fromEntries(GROUP_IDS.map((id) => [id, enabled]));
}

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
    dump() {
      return Object.fromEntries(values);
    },
  };
}

test('all groups start enabled with weights proportional to their card counts', () => {
  const config = createDefaultGroupConfig();

  assert.deepEqual(config.enabled, allEnabled(true));
  assert.deepEqual(config.weights, { ...GROUP_CARD_COUNTS });
  assert.deepEqual(GROUP_IDS, ['G', 'H', 'B', 'C', 'D']);
  assert.deepEqual(GROUP_CARD_COUNTS, { G: 15, H: 19, B: 32, C: 30, D: 30 });
  assert.equal(hasEnabledWeight(config), true);
});

test('normalizing clamps weights and restores missing fields', () => {
  const config = normalizeGroupConfig({
    enabled: { G: false, H: 'yes', B: true },
    weights: { G: 150, H: -8, B: 12.6, C: 'nope', D: null },
  });

  assert.deepEqual(config.enabled, { G: false, H: true, B: true, C: true, D: true });
  assert.deepEqual(config.weights, { G: 100, H: 0, B: 13, C: 30, D: 30 });
});

test('probabilities only use enabled groups with cards and normalize to 100%', () => {
  const config = {
    enabled: allEnabled(true),
    weights: { ...allWeights(1), G: 2 },
  };
  const remaining = { G: 2, H: 0, B: 1, C: 0, D: 0 };
  const probabilities = calculateGroupProbabilities(config, remaining);

  assert.equal(probabilities.G, 2 / 3);
  assert.equal(probabilities.B, 1 / 3);
  assert.equal(probabilities.H, 0);
  assert.equal(probabilities.C, 0);
  assert.equal(probabilities.D, 0);
  assert.equal(Object.values(probabilities).reduce((sum, value) => sum + value, 0), 1);

  const disabled = {
    enabled: { ...allEnabled(true), B: false },
    weights: { G: 2, H: 1, B: 10, C: 1, D: 1 },
  };
  const second = calculateGroupProbabilities(disabled, remaining);

  assert.equal(second.B, 0);
  assert.equal(second.G, 1);
});

test('probabilities are all zero when no selected group has cards', () => {
  const config = { enabled: allEnabled(true), weights: allWeights(1) };
  const probabilities = calculateGroupProbabilities(config, {
    G: 0,
    H: 0,
    B: 0,
    C: 0,
    D: 0,
  });

  assert.deepEqual(probabilities, allWeights(0));
});

test('configuration can be persisted and loaded from storage', () => {
  const storage = memoryStorage();
  const config = normalizeGroupConfig({
    enabled: { G: true, H: false, B: true, C: false, D: true },
    weights: { G: 30, H: 20, B: 40, C: 5, D: 10 },
  });

  assert.equal(saveStoredGroupConfig(config, storage), true);
  assert.deepEqual(loadStoredGroupConfig(storage), config);
  assert.ok(JSON.parse(storage.getItem(GROUP_CONFIG_STORAGE_KEY)).enabled.B);
});

test('invalid stored configuration is ignored', () => {
  const disabled = { enabled: allEnabled(false), weights: allWeights(1) };
  const storage = memoryStorage({
    [GROUP_CONFIG_STORAGE_KEY]: JSON.stringify(disabled),
  });

  assert.equal(loadStoredGroupConfig(storage), null);
  assert.equal(saveStoredGroupConfig(disabled, storage), false);
});

test('unreadable or throwing storage falls back safely', () => {
  const corrupt = memoryStorage({ [GROUP_CONFIG_STORAGE_KEY]: '{not json' });
  assert.equal(loadStoredGroupConfig(corrupt), null);

  const broken = {
    getItem() {
      throw new Error('blocked');
    },
    setItem() {
      throw new Error('blocked');
    },
  };

  assert.equal(loadStoredGroupConfig(broken), null);
  assert.equal(saveStoredGroupConfig(createDefaultGroupConfig(), broken), false);
});
