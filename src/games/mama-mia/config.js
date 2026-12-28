import { CARD_DEFINITIONS, CARD_GROUPS } from './content.js';

export const GROUP_IDS = Object.freeze(Object.keys(CARD_GROUPS));

export const GROUP_CARD_COUNTS = Object.freeze(
  Object.fromEntries(
    GROUP_IDS.map((id) => [
      id,
      CARD_DEFINITIONS.filter((card) => card.group === id).length,
    ]),
  ),
);

export const GROUP_CONFIG_STORAGE_KEY = 'mini-game.mama-mia.group-config.v1';

/**
 * All groups start enabled. Their weights start proportional to card counts,
 * so every card has the same chance until the player changes the mix.
 */
export function createDefaultGroupConfig() {
  return {
    enabled: Object.fromEntries(GROUP_IDS.map((id) => [id, true])),
    weights: Object.fromEntries(
      GROUP_IDS.map((id) => [id, GROUP_CARD_COUNTS[id]]),
    ),
  };
}

/**
 * @param {{ enabled?: Record<string, boolean>, weights?: Record<string, number> }} [input]
 */
export function normalizeGroupConfig(input) {
  const defaults = createDefaultGroupConfig();
  const enabled = {};
  const weights = {};

  for (const id of GROUP_IDS) {
    const inputEnabled = input?.enabled?.[id];
    enabled[id] = typeof inputEnabled === 'boolean' ? inputEnabled : defaults.enabled[id];

    const sourceWeight = input?.weights?.[id];
    const rawWeight = Number(sourceWeight);
    weights[id] =
      sourceWeight !== undefined
      && sourceWeight !== null
      && sourceWeight !== ''
      && Number.isFinite(rawWeight)
        ? Math.min(100, Math.max(0, Math.round(rawWeight)))
        : defaults.weights[id];
  }

  return { enabled, weights };
}

export function hasEnabledWeight(config) {
  return GROUP_IDS.some((id) => config.enabled[id] && config.weights[id] > 0);
}

/**
 * Normalize weights over groups that are enabled and still have cards.
 * Exhausted groups drop out, so active groups automatically share the draw.
 */
export function calculateGroupProbabilities(config, remainingByGroup) {
  let totalWeight = 0;

  for (const id of GROUP_IDS) {
    if (config.enabled[id] && config.weights[id] > 0 && remainingByGroup[id] > 0) {
      totalWeight += config.weights[id];
    }
  }

  const probabilities = {};

  for (const id of GROUP_IDS) {
    probabilities[id] =
      totalWeight > 0
      && config.enabled[id]
      && config.weights[id] > 0
      && remainingByGroup[id] > 0
        ? config.weights[id] / totalWeight
        : 0;
  }

  return probabilities;
}

function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function usableStorage(storage) {
  if (storage === null || storage === false) return null;
  return storage ?? defaultStorage();
}

/**
 * @param {Storage} [storage]
 * @returns {{ enabled: Record<string, boolean>, weights: Record<string, number> } | null}
 */
export function loadStoredGroupConfig(storage) {
  const store = usableStorage(storage);
  if (!store) return null;

  try {
    const raw = store.getItem(GROUP_CONFIG_STORAGE_KEY);
    if (!raw) return null;

    const config = normalizeGroupConfig(JSON.parse(raw));
    return hasEnabledWeight(config) ? config : null;
  } catch {
    return null;
  }
}

/**
 * @param {{ enabled: Record<string, boolean>, weights: Record<string, number> }} config
 * @param {Storage} [storage]
 */
export function saveStoredGroupConfig(config, storage) {
  const store = usableStorage(storage);
  if (!store) return false;

  try {
    const normalized = normalizeGroupConfig(config);
    if (!hasEnabledWeight(normalized)) return false;
    store.setItem(GROUP_CONFIG_STORAGE_KEY, JSON.stringify(normalized));
    return true;
  } catch {
    return false;
  }
}
