/**
 * @typedef {{ name: 'home' } | { name: 'game', gameId: string } | { name: 'not-found' }} Route
 */

/**
 * Parse the app's hash route. Hash routing keeps the game usable on any
 * static host and makes browser back/forward behave naturally.
 *
 * @param {string} hash
 * @returns {Route}
 */
export function parseRoute(hash = '') {
  const rawPath = String(hash).replace(/^#/, '') || '/';
  const path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;

  if (path === '/' || path === '') return { name: 'home' };

  const gameMatch = path.match(/^\/game\/([^/]+)\/?$/);
  if (gameMatch) {
    try {
      return { name: 'game', gameId: decodeURIComponent(gameMatch[1]) };
    } catch {
      return { name: 'not-found' };
    }
  }

  return { name: 'not-found' };
}
