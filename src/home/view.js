import { h } from '../lib/dom.js';
import { filterGames } from '../lib/search.js';
import { createSiteAdminDialog } from '../site/admin-dialog.js';
import { filterVisibleGames } from '../site/config.js';

function createCardStack(game) {
  const cover = game.cover ?? {};

  return h(
    'div',
    { className: 'card-stack', 'aria-hidden': 'true' },
    h(
      'span',
      { className: 'stack-card stack-card--left' },
      h('span', { className: 'stack-card__glyph' }, cover.left ?? 'G'),
    ),
    h(
      'span',
      { className: 'stack-card stack-card--right' },
      h('span', { className: 'stack-card__glyph' }, cover.right ?? 'B'),
    ),
    h(
      'span',
      { className: 'stack-card stack-card--front' },
      h('span', { className: 'stack-card__corner' }, cover.top ?? '126'),
      h('span', { className: 'stack-card__center' }, cover.mark ?? 'M'),
    ),
  );
}

function createGameCard(game) {
  return h(
    'a',
    {
      className: 'game-card',
      href: game.route,
      dataset: { gameId: game.id },
    },
    h(
      'div',
      { className: 'game-card__copy' },
      h('p', { className: 'game-card__eyebrow' }, `NO. ${game.index} / ${game.category}`),
      h('h3', { className: 'game-card__title' }, game.title),
      h('p', { className: 'game-card__description' }, game.description),
      h(
        'div',
        { className: 'tag-row' },
        ...(game.tags ?? []).map((tag) => h('span', { className: 'tag' }, tag)),
      ),
    ),
    h('div', { className: 'game-card__art' }, createCardStack(game)),
    h('span', { className: 'game-card__go', 'aria-hidden': 'true' }, '→'),
  );
}

function createSearchEmpty(query, onClear) {
  return h(
    'div',
    { className: 'search-empty' },
    h('span', { className: 'search-empty__glyph', 'aria-hidden': 'true' }, '♠'),
    h('p', { className: 'search-empty__title' }, '没有找到这个游戏'),
    h(
      'p',
      { className: 'search-empty__copy' },
      `没有和「${query.trim()}」匹配的游戏，换一个关键词试试。`,
    ),
    h(
      'button',
      { type: 'button', className: 'text-button', onClick: onClear },
      '清除搜索',
    ),
  );
}

/**
 * @param {{
 *   games: any[],
 *   config?: { visibleGames: string[] } | null,
 *   state: { query: string },
 *   onSiteConfigChange?: (config: { visibleGames: string[] }) => void,
 * }} options
 */
export function createHomeView({
  games,
  config = null,
  state,
  onSiteConfigChange = () => {},
}) {
  let composing = false;
  let currentConfig = config;

  const resultCount = h('span', {
    className: 'list-count',
    id: 'result-count',
    'aria-live': 'polite',
  });
  const list = h('div', { className: 'game-list', id: 'game-list' });
  const emptyHost = h('div', { className: 'empty-host' });

  const input = h('input', {
    id: 'game-search',
    className: 'search-input',
    type: 'search',
    name: 'q',
    placeholder: '搜索游戏',
    autocomplete: 'off',
    spellcheck: 'false',
    enterkeyhint: 'search',
    value: state.query ?? '',
    'aria-controls': 'game-list',
    onInput(event) {
      if (composing || event.isComposing) return;
      applyQuery(event.currentTarget.value);
    },
    onCompositionStart() {
      composing = true;
    },
    onCompositionEnd(event) {
      composing = false;
      applyQuery(event.currentTarget.value);
    },
  });

  const clearButton = h(
    'button',
    {
      type: 'button',
      className: 'search-clear',
      'aria-label': '清除搜索',
      onClick: clearSearch,
    },
    '×',
  );

  const searchForm = h(
    'form',
    { className: 'search', role: 'search', onSubmit: (event) => event.preventDefault() },
    h('label', { className: 'sr-only', for: 'game-search' }, '搜索游戏'),
    h('span', { className: 'search-icon', 'aria-hidden': 'true' }),
    input,
    clearButton,
  );

  const heading = h(
    'h1',
    { id: 'home-title', className: 'site-title route-title', tabindex: '-1' },
    h('span', { className: 'site-title__line' }, 'MINI'),
    h(
      'span',
      { className: 'site-title__line site-title__line--accent' },
      'GAME',
      h('span', { className: 'site-title__dot', 'aria-hidden': 'true' }, '.'),
    ),
  );

  function applyQuery(nextQuery) {
    state.query = nextQuery;
    renderResults();
  }

  function clearSearch() {
    input.value = '';
    applyQuery('');
    input.focus();
  }

  function renderResults() {
    const query = state.query ?? '';
    const visibleGames = filterVisibleGames(games, currentConfig);
    const results = filterGames(visibleGames, query);
    const hasQuery = query.trim().length > 0;

    list.replaceChildren(...results.map(createGameCard));
    list.hidden = results.length === 0;

    resultCount.textContent = hasQuery
      ? `${results.length} 个结果`
      : `${results.length} 款游戏`;

    clearButton.hidden = query.length === 0;

    if (hasQuery && results.length === 0) {
      emptyHost.replaceChildren(createSearchEmpty(query, clearSearch));
    } else {
      emptyHost.replaceChildren();
    }
  }

  const adminDialog = createSiteAdminDialog({
    games,
    currentConfig,
    onConfigChange(nextConfig) {
      currentConfig = nextConfig;
      onSiteConfigChange(nextConfig);
      renderResults();
    },
  });

  const adminButton = h(
    'button',
    {
      type: 'button',
      className: 'config-launcher admin-launcher',
      'aria-haspopup': 'dialog',
      'aria-controls': 'site-admin-dialog',
      onClick: () => adminDialog.open(),
    },
    h(
      'span',
      { className: 'config-launcher__icon', 'aria-hidden': 'true' },
      h('i'),
      h('i'),
      h('i'),
    ),
    h('span', {}, '管理'),
  );

  const element = h(
    'main',
    { className: 'page home', 'aria-labelledby': 'home-title' },
    h(
      'header',
      { className: 'home__hero' },
      h(
        'div',
        { className: 'home__topline' },
        h('p', { className: 'eyebrow' }, 'POCKET ARCADE'),
        adminButton,
      ),
      heading,
      h('p', { className: 'home__lede' }, '挑一个游戏，马上开局。'),
    ),
    searchForm,
    h(
      'section',
      { className: 'shelf', 'aria-labelledby': 'shelf-title' },
      h(
        'div',
        { className: 'shelf__heading' },
        h('h2', { className: 'shelf__title', id: 'shelf-title' }, '游戏库'),
        h('span', { className: 'shelf__meta' }, resultCount),
      ),
      list,
      emptyHost,
    ),
    adminDialog.element,
  );

  renderResults();

  return {
    element,
    heading,
    destroy() {
      adminDialog.destroy();
    },
  };
}
