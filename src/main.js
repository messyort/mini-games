import { GAMES } from './games/catalog.js';
import { loadStoredGroupConfig } from './games/mama-mia/config.js';
import { createMamaMiaView } from './games/mama-mia/view.js';
import { createSession } from './games/mama-mia/session.js';
import { createTexasHoldemView } from './games/texas-holdem/view.js';
import { createOpenRangesPageView } from './games/texas-holdem/open-ranges-page-view.js';
import { createRulesPageView } from './games/texas-holdem/rules-page-view.js';
import { createHomeView } from './home/view.js';
import { h } from './lib/dom.js';
import { parseRoute } from './router.js';
import { filterVisibleGames, loadSiteConfig } from './site/config.js';

const GAME_VIEWS = new Map([
  ['mama-mia', () => createMamaMiaView({ session: getSession('mama-mia') })],
  ['texas-holdem', () => createTexasHoldemView()],
]);

const RULES_VIEWS = new Map([
  ['texas-holdem', () => createRulesPageView()],
]);

const OPEN_VIEWS = new Map([
  ['texas-holdem', () => createOpenRangesPageView()],
]);

const root = document.querySelector('#app');
const sessions = new Map();
const homeState = { query: '' };
let siteConfig = null;
let activeView = null;

function getSession(gameId) {
  if (!sessions.has(gameId)) {
    const storedConfig = gameId === 'mama-mia' ? loadStoredGroupConfig() : null;
    sessions.set(gameId, createSession(storedConfig ? { config: storedConfig } : {}));
  }
  return sessions.get(gameId);
}

function createNotFoundView() {
  const heading = h(
    'h1',
    { id: 'not-found-title', className: 'not-found__title route-title', tabindex: '-1' },
    '这局找不到。',
  );

  return {
    element: h(
      'main',
      { className: 'page not-found', 'aria-labelledby': 'not-found-title' },
      h('p', { className: 'eyebrow' }, 'LOST CARD'),
      heading,
      h('p', { className: 'not-found__copy' }, '地址可能写错了，回到游戏库重新挑一个吧。'),
      h('a', { className: 'not-found__link', href: '#/' }, '返回游戏库'),
    ),
    heading,
  };
}

function visibleGames() {
  return filterVisibleGames(GAMES, siteConfig);
}

function createHomeRouteView() {
  return createHomeView({
    games: GAMES,
    config: siteConfig,
    state: homeState,
    onSiteConfigChange(nextConfig) {
      siteConfig = nextConfig;
    },
  });
}

function renderRoute(route) {
  activeView?.destroy?.();

  let view;
  let title;
  const requestedGame =
    route.name === 'game' || route.name === 'rules' || route.name === 'open'
      ? GAMES.find((item) => item.id === route.gameId)
      : null;
  const hiddenGame =
    requestedGame !== null && !visibleGames().some((game) => game.id === requestedGame.id);

  if (route.name === 'home' || hiddenGame) {
    if (hiddenGame) {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}#/`,
      );
    }
    view = createHomeRouteView();
    title = 'MINI GAME · 手机小游戏';
  } else if (route.name === 'game') {
    const game = GAMES.find((item) => item.id === route.gameId);
    const createView = GAME_VIEWS.get(route.gameId);

    if (game && createView) {
      view = createView();
      title = `${game.title} · MINI GAME`;
    }
  } else if (route.name === 'rules') {
    const game = GAMES.find((item) => item.id === route.gameId);
    const createRulesView = RULES_VIEWS.get(route.gameId);

    if (game && createRulesView) {
      view = createRulesView();
      title = '德州扑克规则 · MINI GAME';
    }
  } else if (route.name === 'open') {
    const game = GAMES.find((item) => item.id === route.gameId);
    const createOpenView = OPEN_VIEWS.get(route.gameId);

    if (game && createOpenView) {
      view = createOpenView();
      title = '翻前 Open 范围 · MINI GAME';
    }
  }

  if (!view) {
    view = createNotFoundView();
    title = '找不到游戏 · MINI GAME';
  }

  root.replaceChildren(view.element);
  activeView = view;
  document.title = title;
  window.scrollTo(0, 0);
  view.heading?.focus({ preventScroll: true });
}

async function start() {
  siteConfig = await loadSiteConfig();

  if (!window.location.hash) {
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}#/`,
    );
  }

  window.addEventListener('hashchange', () => {
    renderRoute(parseRoute(window.location.hash));
  });

  renderRoute(parseRoute(window.location.hash));
}

start();
