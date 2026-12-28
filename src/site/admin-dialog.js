import { h } from '../lib/dom.js';
import {
  GitHubConfigError,
  clearAdminToken,
  loadAdminToken,
  normalizeSiteConfig,
  readSiteConfigFromGitHub,
  saveAdminToken,
  writeSiteConfigToGitHub,
} from './config.js';

const TOKEN_CREATE_URL = 'https://github.com/settings/personal-access-tokens/new';

function describeGitHubError(error) {
  if (error?.name === 'AbortError') return '请求已取消。';

  if (error instanceof GitHubConfigError) {
    if (error.status === 401) return 'GitHub Token 无效或已过期。';
    if (error.status === 403) {
      return 'GitHub 拒绝访问。请确认 Token 给了该仓库 Contents 读写权限，或稍后重试。';
    }
    if (error.status === 404) {
      return '找不到仓库或配置文件。请确认 Token 可以访问 messyort/mini-games。';
    }
    if (error.status === 409) {
      return 'GitHub 上的配置刚刚被更新。请断开后重新连接，再保存。';
    }
    if (error.status === 422) {
      return 'GitHub 拒绝了这次提交，请检查仓库和分支权限。';
    }
    return error.message || 'GitHub 请求失败。';
  }

  return '无法连接 GitHub，请检查网络后重试。';
}

function gameMeta(game) {
  return [game.category, ...(game.tags ?? [])].filter(Boolean).join(' · ');
}

/**
 * @param {{
 *   games: any[],
 *   currentConfig: { visibleGames: string[] } | null,
 *   onConfigChange: (config: { visibleGames: string[] }) => void,
 * }} options
 */
export function createSiteAdminDialog({ games, currentConfig, onConfigChange }) {
  const fallbackConfig =
    normalizeSiteConfig(currentConfig) ?? { visibleGames: games.map((game) => game.id) };

  let token = '';
  let fileSha = null;
  let connected = false;
  let busy = false;
  let aborter = null;

  const tokenInput = h('input', {
    type: 'password',
    id: 'site-admin-token',
    className: 'admin-token-input',
    placeholder: 'github_pat_...',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    'aria-describedby': 'site-admin-token-help',
  });

  const errorNode = h('p', {
    className: 'config-error',
    role: 'alert',
    hidden: true,
  });
  const statusNode = h('p', {
    className: 'admin-status',
    role: 'status',
    'aria-live': 'polite',
  });
  const gameSummary = h('p', { className: 'admin-game-summary' });

  const gameRows = games.map((game) => {
    const checkbox = h('input', {
      type: 'checkbox',
      className: 'group-toggle__input',
      id: `site-visible-${game.id}`,
    });
    const row = h(
      'label',
      { className: 'admin-game' },
      checkbox,
      h('span', { className: 'group-switch', 'aria-hidden': 'true' }),
      h(
        'span',
        { className: 'admin-game__copy' },
        h('span', { className: 'admin-game__title' }, game.title),
        h('span', { className: 'admin-game__meta' }, gameMeta(game)),
      ),
    );

    checkbox.addEventListener('change', () => {
      clearMessages();
      updateGameSummary();
    });

    return { game, checkbox, row };
  });

  const tokenSection = h(
    'section',
    { className: 'admin-token-section' },
    h('p', { className: 'admin-section-title' }, '连接 GitHub'),
    h(
      'p',
      { className: 'config-copy' },
      '首页显示哪些游戏由仓库里的 site-config.json 决定，所有访客读取同一份配置。修改需要 GitHub 写权限。',
    ),
    h('label', { className: 'admin-label', for: 'site-admin-token' }, 'GitHub Token'),
    tokenInput,
    h(
      'p',
      { className: 'admin-help', id: 'site-admin-token-help' },
      '建议创建 fine-grained token：Repository access 选择 messyort/mini-games，Repository permissions 里的 Contents 选择 Read and write。',
    ),
    h(
      'a',
      {
        className: 'admin-link',
        href: TOKEN_CREATE_URL,
        target: '_blank',
        rel: 'noopener noreferrer',
      },
      '创建 fine-grained token',
    ),
    h(
      'p',
      { className: 'admin-help admin-help--subtle' },
      'Token 只保存在当前标签页（关闭标签页后清除），不会写入仓库或本站代码。',
    ),
  );

  const gamesSection = h(
    'section',
    { className: 'admin-games-section', hidden: true },
    h('p', { className: 'admin-section-title' }, '首页显示'),
    h('div', { className: 'admin-game-list' }, ...gameRows.map((row) => row.row)),
    gameSummary,
    h(
      'p',
      { className: 'admin-help admin-help--subtle' },
      '应用后当前页面会立即更新；其他访客要等 GitHub Pages 重新部署后才会看到同样的配置。',
    ),
  );

  const primaryButton = h(
    'button',
    { type: 'submit', className: 'config-action config-action--apply' },
    '连接 GitHub',
  );
  const secondaryButton = h(
    'button',
    { type: 'button', className: 'config-action config-action--ghost', onClick: handleSecondary },
    '关闭',
  );
  const closeButton = h(
    'button',
    {
      type: 'button',
      className: 'config-close',
      'aria-label': '关闭站点配置',
      onClick: () => close(),
    },
    '×',
  );

  const form = h(
    'form',
    { className: 'config-panel admin-panel', novalidate: true, onSubmit: handleSubmit },
    h(
      'header',
      { className: 'config-header' },
      h(
        'div',
        {},
        h('p', { className: 'eyebrow' }, 'SITE CONTROL'),
        h('h2', { className: 'config-title', id: 'site-admin-title' }, '站点配置'),
      ),
      closeButton,
    ),
    h(
      'div',
      { className: 'config-scroll' },
      tokenSection,
      gamesSection,
      h(
        'p',
        { className: 'config-note' },
        '保存会提交到 GitHub 仓库的 site-config.json；提交者显示为 Token 所属账号。',
      ),
      errorNode,
      statusNode,
    ),
    h('div', { className: 'config-actions' }, secondaryButton, primaryButton),
  );

  const dialog = h(
    'dialog',
    {
      className: 'config-dialog admin-dialog',
      id: 'site-admin-dialog',
      'aria-labelledby': 'site-admin-title',
    },
    form,
  );

  dialog.addEventListener('cancel', (event) => {
    if (busy) event.preventDefault();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog && !busy) close();
  });

  dialog.addEventListener('close', () => {
    tokenInput.value = '';
    tokenInput.disabled = false;
  });

  function clearMessages() {
    errorNode.hidden = true;
    errorNode.textContent = '';
    statusNode.textContent = '';
  }

  function showError(message) {
    errorNode.textContent = message;
    errorNode.hidden = false;
    statusNode.textContent = '';
  }

  function showStatus(message) {
    statusNode.textContent = message;
  }

  function updateGameSummary() {
    const selected = gameRows.filter((row) => row.checkbox.checked).length;
    gameSummary.textContent = `首页显示 ${selected} / ${games.length} 个游戏`;
  }

  function updateActions() {
    primaryButton.textContent = busy
      ? connected
        ? '提交中…'
        : '连接中…'
      : connected
        ? '保存并发布'
        : '连接 GitHub';
    secondaryButton.textContent = connected ? '断开' : '关闭';

    primaryButton.disabled = busy;
    secondaryButton.disabled = busy;
    closeButton.disabled = busy;
    tokenInput.disabled = busy;
    for (const row of gameRows) row.checkbox.disabled = busy;
  }

  function showTokenForm() {
    connected = false;
    tokenSection.hidden = false;
    gamesSection.hidden = true;
    updateActions();
  }

  function showGames(config) {
    connected = true;
    tokenSection.hidden = true;
    gamesSection.hidden = false;
    for (const row of gameRows) {
      row.checkbox.checked = config.visibleGames.includes(row.game.id);
    }
    updateGameSummary();
    updateActions();
  }

  async function connect(tokenValue, { fromStorage = false } = {}) {
    const nextToken = tokenValue.trim();
    if (!nextToken) {
      showError('请输入 GitHub Token。');
      tokenInput.focus();
      return;
    }

    busy = true;
    clearMessages();
    showStatus('正在验证 Token 并读取 GitHub 配置…');
    updateActions();

    const controller = new AbortController();
    aborter = controller;

    try {
      const result = await readSiteConfigFromGitHub({
        token: nextToken,
        signal: controller.signal,
      });
      token = nextToken;
      fileSha = result.sha;
      saveAdminToken(token);
      tokenInput.value = '';
      showGames(result.config ?? fallbackConfig);
      showStatus(
        result.config
          ? '已读取 GitHub 上的最新配置。'
          : '仓库里还没有 site-config.json，首次保存时会创建。',
      );
    } catch (error) {
      showTokenForm();
      showError(describeGitHubError(error));
      if (fromStorage && (error?.status === 401 || error?.status === 403)) {
        clearAdminToken();
      }
    } finally {
      busy = false;
      aborter = null;
      updateActions();
    }
  }

  async function save() {
    const selected = gameRows
      .filter((row) => row.checkbox.checked)
      .map((row) => row.game.id);

    if (selected.length === 0) {
      showError('至少保留一个首页游戏。');
      return;
    }

    const nextConfig = { visibleGames: selected };
    busy = true;
    clearMessages();
    showStatus('正在提交到 GitHub…');
    updateActions();

    const controller = new AbortController();
    aborter = controller;

    try {
      const result = await writeSiteConfigToGitHub({
        token,
        config: nextConfig,
        sha: fileSha,
        signal: controller.signal,
      });
      fileSha = result.sha ?? fileSha;
      showStatus('已提交。GitHub Pages 更新后，其他访客会看到同样的首页；当前页面已经立即应用。');
      onConfigChange(nextConfig);
    } catch (error) {
      showError(describeGitHubError(error));
    } finally {
      busy = false;
      aborter = null;
      updateActions();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    if (connected) {
      void save();
    } else {
      void connect(tokenInput.value);
    }
  }

  function handleSecondary() {
    if (busy) return;
    if (connected) disconnect();
    else close();
  }

  function disconnect() {
    if (busy) return;
    aborter?.abort();
    aborter = null;
    token = '';
    fileSha = null;
    clearAdminToken();
    clearMessages();
    tokenInput.value = '';
    showTokenForm();
    tokenInput.focus();
  }

  function open() {
    if (dialog.open) return;

    token = '';
    fileSha = null;
    busy = false;
    tokenInput.value = '';
    tokenInput.disabled = false;
    tokenSection.hidden = false;
    gamesSection.hidden = true;
    clearMessages();
    showTokenForm();

    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');

    const storedToken = loadAdminToken();
    if (storedToken) {
      tokenInput.value = storedToken;
      void connect(storedToken, { fromStorage: true });
    } else {
      tokenInput.focus();
    }
  }

  function close() {
    if (busy) return;
    if (typeof dialog.close === 'function') dialog.close();
    else {
      dialog.removeAttribute('open');
      tokenInput.value = '';
    }
  }

  return {
    element: dialog,
    open,
    close,
    destroy() {
      aborter?.abort();
      if (dialog.open) {
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
      }
      tokenInput.value = '';
    },
  };
}
