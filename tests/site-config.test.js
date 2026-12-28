import test from 'node:test';
import assert from 'node:assert/strict';

import { GAMES } from '../src/games/catalog.js';
import {
  GitHubConfigError,
  clearAdminToken,
  filterVisibleGames,
  loadAdminToken,
  loadSiteConfig,
  normalizeSiteConfig,
  readSiteConfigFromGitHub,
  saveAdminToken,
  writeSiteConfigToGitHub,
} from '../src/site/config.js';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
    removeItem(key) {
      values.delete(key);
    },
  };
}

test('site configuration requires at least one unique game id', () => {
  assert.deepEqual(normalizeSiteConfig({ visibleGames: ['mama-mia', 'mama-mia', ' texas-holdem '] }), {
    visibleGames: ['mama-mia', 'texas-holdem'],
  });
  assert.equal(normalizeSiteConfig({ visibleGames: [] }), null);
  assert.equal(normalizeSiteConfig({ visibleGames: ['  ', 42] }), null);
  assert.equal(normalizeSiteConfig({}), null);
  assert.equal(normalizeSiteConfig(null), null);
});

test('visible game filtering follows configuration order and ignores unknown ids', () => {
  const onlyTexas = filterVisibleGames(GAMES, { visibleGames: ['texas-holdem'] });
  const both = filterVisibleGames(GAMES, {
    visibleGames: ['texas-holdem', 'mama-mia'],
  });
  const mixed = filterVisibleGames(GAMES, {
    visibleGames: ['missing', 'mama-mia'],
  });
  const unknownOnly = filterVisibleGames(GAMES, { visibleGames: ['missing'] });

  assert.deepEqual(onlyTexas.map((game) => game.id), ['texas-holdem']);
  assert.deepEqual(both.map((game) => game.id), ['texas-holdem', 'mama-mia']);
  assert.deepEqual(mixed.map((game) => game.id), ['mama-mia']);
  assert.deepEqual(unknownOnly.map((game) => game.id), GAMES.map((game) => game.id));
  assert.deepEqual(
    filterVisibleGames(GAMES, null).map((game) => game.id),
    GAMES.map((game) => game.id),
  );
});

test('homepage configuration loads from the same origin with no stale cache', async () => {
  let requested;
  const config = await loadSiteConfig({
    baseUrl: 'https://example.test/mini-games/',
    fetchImpl: async (url, options) => {
      requested = { url, options };
      return jsonResponse({ visibleGames: ['mama-mia'] });
    },
  });

  assert.deepEqual(config, { visibleGames: ['mama-mia'] });
  assert.equal(requested.url.href, 'https://example.test/mini-games/site-config.json');
  assert.equal(requested.options.cache, 'no-store');
});

test('homepage falls back to all games when the config is unavailable or invalid', async () => {
  const notFound = await loadSiteConfig({
    baseUrl: 'https://example.test/',
    fetchImpl: async () => new Response('missing', { status: 404 }),
  });
  const invalid = await loadSiteConfig({
    baseUrl: 'https://example.test/',
    fetchImpl: async () => jsonResponse({ visibleGames: [] }),
  });
  const broken = await loadSiteConfig({
    baseUrl: 'https://example.test/',
    fetchImpl: async () => {
      throw new Error('offline');
    },
  });

  assert.equal(notFound, null);
  assert.equal(invalid, null);
  assert.equal(broken, null);
});

test('GitHub reads decode the repository JSON and current sha', async () => {
  const encoded = Buffer.from(
    JSON.stringify({ visibleGames: ['mama-mia', 'texas-holdem'] }),
    'utf8',
  ).toString('base64');
  let request;

  const result = await readSiteConfigFromGitHub({
    token: 'github_pat_test',
    fetchImpl: async (url, options) => {
      request = { url, options };
      return jsonResponse({
        content: `${encoded.slice(0, 20)}\n${encoded.slice(20)}`,
        sha: 'abc123',
      });
    },
  });

  assert.deepEqual(result.config, {
    visibleGames: ['mama-mia', 'texas-holdem'],
  });
  assert.equal(result.sha, 'abc123');
  assert.match(request.url, /api\.github\.com\/repos\/messyort\/mini-games\/contents\/site-config\.json\?ref=main$/);
  assert.equal(request.options.headers.Authorization, 'Bearer github_pat_test');
  assert.equal(request.options.headers['X-GitHub-Api-Version'], '2022-11-28');
});

test('GitHub can report a missing config file and surfaces API errors', async () => {
  const missing = await readSiteConfigFromGitHub({
    token: 'github_pat_test',
    fetchImpl: async () => new Response('not found', { status: 404 }),
  });
  assert.deepEqual(missing, { config: null, sha: null });

  await assert.rejects(
    readSiteConfigFromGitHub({
      token: 'github_pat_test',
      fetchImpl: async () => jsonResponse({ message: 'Bad credentials' }, 401),
    }),
    (error) => error instanceof GitHubConfigError && error.status === 401,
  );
});

test('GitHub writes send a base64 encoded JSON file with the expected sha', async () => {
  let request;

  const result = await writeSiteConfigToGitHub({
    token: 'github_pat_test',
    config: { visibleGames: ['texas-holdem'] },
    sha: 'abc123',
    fetchImpl: async (url, options) => {
      request = { url, options };
      return jsonResponse({
        content: { sha: 'def456' },
        commit: { html_url: 'https://github.com/example/commit/def456' },
      });
    },
  });

  const body = JSON.parse(request.options.body);
  const decoded = JSON.parse(Buffer.from(body.content, 'base64').toString('utf8'));

  assert.equal(request.options.method, 'PUT');
  assert.equal(request.options.headers['Content-Type'], 'application/json');
  assert.equal(body.branch, 'main');
  assert.equal(body.sha, 'abc123');
  assert.deepEqual(decoded, { visibleGames: ['texas-holdem'] });
  assert.equal(result.sha, 'def456');
  assert.equal(result.commitUrl, 'https://github.com/example/commit/def456');
});

test('GitHub rejects commits that would remove every visible game', async () => {
  await assert.rejects(
    writeSiteConfigToGitHub({
      token: 'github_pat_test',
      config: { visibleGames: [] },
      fetchImpl: async () => {
        throw new Error('should not call fetch');
      },
    }),
    (error) => error instanceof GitHubConfigError && error.status === 422,
  );
});

test('GitHub conflicts remain distinguishable for the admin UI', async () => {
  await assert.rejects(
    writeSiteConfigToGitHub({
      token: 'github_pat_test',
      config: { visibleGames: ['mama-mia'] },
      sha: 'old',
      fetchImpl: async () => jsonResponse({ message: 'sha does not match' }, 409),
    }),
    (error) => error instanceof GitHubConfigError && error.status === 409,
  );
});

test('the admin token is kept in browser session storage only when connected', () => {
  const storage = memoryStorage();

  assert.equal(loadAdminToken(storage), '');
  assert.equal(saveAdminToken('github_pat_test', storage), true);
  assert.equal(loadAdminToken(storage), 'github_pat_test');
  clearAdminToken(storage);
  assert.equal(loadAdminToken(storage), '');
  assert.equal(saveAdminToken('', storage), false);
});
