export const SITE_CONFIG_FILENAME = 'site-config.json';
export const SITE_REPO = 'messyort/mini-games';
export const SITE_BRANCH = 'main';
export const SITE_CONFIG_PATH = 'site-config.json';
export const GITHUB_API_BASE = 'https://api.github.com';
export const ADMIN_TOKEN_STORAGE_KEY = 'mini-game.admin-token.v1';

export class GitHubConfigError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'GitHubConfigError';
    this.status = status;
  }
}

export function normalizeSiteConfig(input) {
  if (!input || typeof input !== 'object' || !Array.isArray(input.visibleGames)) {
    return null;
  }

  const visibleGames = [];
  for (const candidate of input.visibleGames) {
    if (typeof candidate !== 'string') continue;
    const id = candidate.trim();
    if (!id || visibleGames.includes(id)) continue;
    visibleGames.push(id);
  }

  return visibleGames.length > 0 ? { visibleGames } : null;
}

export function filterVisibleGames(games, config) {
  if (!config) return [...games];

  const byId = new Map(games.map((game) => [game.id, game]));
  const visible = config.visibleGames.map((id) => byId.get(id)).filter(Boolean);
  return visible.length > 0 ? visible : [...games];
}

export async function loadSiteConfig({
  fetchImpl = fetch,
  baseUrl = typeof document !== 'undefined' ? document.baseURI : null,
  signal,
} = {}) {
  if (!baseUrl) return null;

  try {
    const response = await fetchImpl(new URL(SITE_CONFIG_FILENAME, baseUrl), {
      cache: 'no-store',
      signal,
    });
    if (!response.ok) return null;
    return normalizeSiteConfig(await response.json());
  } catch {
    return null;
  }
}

function resolveStorage(storage) {
  if (storage !== undefined) return storage;
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

export function loadAdminToken(storage) {
  const store = resolveStorage(storage);
  if (!store) return '';
  try {
    return String(store.getItem(ADMIN_TOKEN_STORAGE_KEY) ?? '').trim();
  } catch {
    return '';
  }
}

export function saveAdminToken(token, storage) {
  const store = resolveStorage(storage);
  if (!store || !token) return false;
  try {
    store.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
    return true;
  } catch {
    return false;
  }
}

export function clearAdminToken(storage) {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.removeItem(ADMIN_TOKEN_STORAGE_KEY);
  } catch {
    // Storage can be unavailable in private/restricted browsers.
  }
}

function githubHeaders(token) {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

function contentsUrl() {
  return `${GITHUB_API_BASE}/repos/${SITE_REPO}/contents/${encodeURIComponent(SITE_CONFIG_PATH)}`;
}

function encodeBase64Utf8(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;

  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }

  return btoa(binary);
}

function decodeBase64Utf8(text) {
  const binary = atob(text.replace(/\s+/g, ''));
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function createGitHubError(response) {
  let message = `GitHub 请求失败（${response.status}）`;
  try {
    const body = await response.json();
    if (body?.message) message = body.message;
  } catch {
    // Keep the generic status message.
  }
  return new GitHubConfigError(message, response.status);
}

/**
 * @param {{ token: string, fetchImpl?: typeof fetch, signal?: AbortSignal }} options
 */
export async function readSiteConfigFromGitHub({ token, fetchImpl = fetch, signal }) {
  if (!token) throw new GitHubConfigError('缺少 GitHub Token。', 401);

  const response = await fetchImpl(
    `${contentsUrl()}?ref=${encodeURIComponent(SITE_BRANCH)}`,
    { headers: githubHeaders(token), signal },
  );

  if (response.status === 404) {
    return { config: null, sha: null };
  }
  if (!response.ok) throw await createGitHubError(response);

  const data = await response.json();
  if (typeof data?.content !== 'string' || typeof data?.sha !== 'string') {
    throw new GitHubConfigError('GitHub 返回的文件数据格式不正确。');
  }

  let raw;
  try {
    raw = decodeBase64Utf8(data.content);
  } catch {
    throw new GitHubConfigError('GitHub 上的配置文件无法解码。');
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new GitHubConfigError('GitHub 上的 site-config.json 不是有效 JSON。');
  }

  const config = normalizeSiteConfig(parsed);
  if (!config) {
    throw new GitHubConfigError('site-config.json 至少需要包含一个 visibleGames 条目。');
  }

  return { config, sha: data.sha };
}

/**
 * @param {{
 *   token: string,
 *   config: { visibleGames: string[] },
 *   sha?: string | null,
 *   fetchImpl?: typeof fetch,
 *   signal?: AbortSignal,
 * }} options
 */
export async function writeSiteConfigToGitHub({
  token,
  config,
  sha,
  fetchImpl = fetch,
  signal,
}) {
  if (!token) throw new GitHubConfigError('缺少 GitHub Token。', 401);

  const normalized = normalizeSiteConfig(config);
  if (!normalized) {
    throw new GitHubConfigError('至少需要保留一个要显示的游戏。', 422);
  }

  const content = `${JSON.stringify(normalized, null, 2)}\n`;
  const payload = {
    message: 'Update homepage visible games',
    content: encodeBase64Utf8(content),
    branch: SITE_BRANCH,
    ...(sha ? { sha } : {}),
  };

  const response = await fetchImpl(contentsUrl(), {
    method: 'PUT',
    headers: {
      ...githubHeaders(token),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) throw await createGitHubError(response);

  const data = await response.json();
  return {
    sha: data?.content?.sha ?? null,
    commitUrl: data?.commit?.html_url ?? null,
  };
}
