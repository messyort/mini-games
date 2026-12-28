import { h } from '../../lib/dom.js';
import {
  GROUP_IDS,
  calculateGroupProbabilities,
  createDefaultGroupConfig,
  hasEnabledWeight,
  normalizeGroupConfig,
  saveStoredGroupConfig,
} from './config.js';
import { CARD_DEFINITIONS, CARD_GROUPS, DECK_NOTICE } from './content.js';
import {
  activeRemaining,
  drawCard,
  isExhausted,
  remainingByGroup,
  resetSession,
  setSessionConfig,
} from './session.js';

const EMPTY_CONTENT_LABEL = '牌面内容待补充';
const DRAW_LOCK_MS = 360;
const DOUBLE_TAP_MS = 300;

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

function clampWeight(value) {
  return Math.min(100, Math.max(0, Math.round(value)));
}

function formatChance(probability) {
  const percent = probability * 100;
  if (percent === 0) return '0%';
  return `${Number(percent.toFixed(1))}%`;
}

function createCardFront(card) {
  const group = CARD_GROUPS[card.group];
  const title = card.title.trim();
  const content = card.content.trim();
  const hasContent = content.length > 0;

  return h(
    'article',
    { className: `poker-card poker-card--front prompt-card group-${group.tone}` },
    h('span', { className: 'prompt-card__watermark', 'aria-hidden': 'true' }, group.code),
    h(
      'div',
      { className: 'prompt-card__header' },
      h('span', { className: 'prompt-card__group' }, group.name),
      h('span', { className: 'prompt-card__id' }, card.id),
    ),
    h(
      'div',
      { className: 'prompt-card__body' },
      h('h2', { className: 'prompt-card__title' }, title || '未命名牌'),
      h('span', { className: 'prompt-card__rule', 'aria-hidden': 'true' }),
      h(
        'p',
        {
          className: hasContent
            ? 'prompt-card__content'
            : 'prompt-card__content prompt-card__content--empty',
        },
        hasContent ? content : EMPTY_CONTENT_LABEL,
      ),
    ),
    h(
      'div',
      { className: 'prompt-card__footer', 'aria-hidden': 'true' },
      h('span', { className: 'prompt-card__brand' }, 'MAMA MIA'),
      h('span', { className: 'prompt-card__count' }, `${CARD_DEFINITIONS.length} CARDS`),
    ),
  );
}

function createCardBack() {
  return h(
    'div',
    { className: 'poker-card poker-card--back', 'aria-hidden': 'true' },
    h('span', { className: 'card-back__corner card-back__corner--top' }, '♠'),
    h(
      'div',
      { className: 'card-back__seal' },
      h('span', { className: 'card-back__mark' }, 'M'),
      h('span', { className: 'card-back__roll' }, 'MAMA MIA'),
    ),
    h('span', { className: 'card-back__corner card-back__corner--bottom' }, '♠'),
  );
}

function cardLabel(card) {
  return `${CARD_GROUPS[card.group].name} ${card.id}「${card.title}」`;
}

/**
 * @param {{ session: ReturnType<import('./session.js').createSession> }} options
 */
export function createMamaMiaView({ session }) {
  let locked = false;
  let lockTimer = null;
  let lastCardTapAt = 0;
  let lastFullscreenTapAt = 0;
  let fullscreenTapTimer = null;
  let configDraft = normalizeGroupConfig(session.config);
  let configRemaining = remainingByGroup(session);

  const remainingValue = h('strong', { className: 'deck-status__value' }, String(activeRemaining(session)));
  const cardStage = h('div', { className: 'card-stage' });
  const hint = h('p', { className: 'game-hint', id: 'draw-hint' });
  const status = h('p', {
    className: 'sr-only',
    role: 'status',
    'aria-live': 'polite',
    'aria-atomic': 'true',
  });

  const primaryButton = h(
    'button',
    {
      type: 'button',
      className: 'primary-button',
      id: 'draw-card',
      'aria-describedby': 'draw-hint',
      onClick: handlePrimaryAction,
    },
    '发一张牌',
  );

  const resetButton = h(
    'button',
    {
      type: 'button',
      className: 'quiet-button',
      onClick: requestReset,
    },
    '重新开始',
  );

  const configButton = h(
    'button',
    {
      type: 'button',
      className: 'config-launcher',
      'aria-haspopup': 'dialog',
      'aria-controls': 'group-config-dialog',
      onClick: openConfigDialog,
    },
    h(
      'span',
      { className: 'config-launcher__icon', 'aria-hidden': 'true' },
      h('i'),
      h('i'),
      h('i'),
    ),
    h('span', {}, '配置'),
  );

  const configError = h('p', {
    className: 'config-error',
    role: 'alert',
    hidden: true,
  });
  const configSummary = h('p', { className: 'config-summary' });
  const configList = h('div', { className: 'config-list' });
  const configRows = new Map();

  for (const id of GROUP_IDS) {
    const group = CARD_GROUPS[id];
    const checkbox = h('input', {
      type: 'checkbox',
      className: 'group-toggle__input',
      id: `group-enabled-${id}`,
    });
    const weightInput = h('input', {
      type: 'number',
      className: 'group-weight__input',
      id: `group-weight-${id}`,
      min: '0',
      max: '100',
      step: '1',
      inputmode: 'numeric',
    });
    const meta = h('span', { className: 'group-option__meta' });
    const effective = h('span', { className: 'group-weight__effective' });
    const row = h(
      'div',
      { className: `group-option group-${group.tone}`, dataset: { group: id } },
      h(
        'label',
        { className: 'group-toggle' },
        checkbox,
        h('span', { className: 'group-switch', 'aria-hidden': 'true' }),
        h(
          'span',
          { className: 'group-toggle__copy' },
          h('span', { className: 'group-toggle__name' }, group.name),
          meta,
        ),
      ),
      h(
        'div',
        { className: 'group-weight' },
        h('label', { className: 'sr-only', for: `group-weight-${id}` }, `${group.name}权重`),
        h(
          'div',
          { className: 'group-weight__field' },
          weightInput,
          h('span', { className: 'group-weight__unit', 'aria-hidden': 'true' }, '权重'),
        ),
        effective,
      ),
    );

    checkbox.addEventListener('change', () => {
      configDraft.enabled[id] = checkbox.checked;
      weightInput.disabled = !checkbox.checked;
      clearConfigError();
      updateConfigMetrics();
    });

    weightInput.addEventListener('input', () => {
      if (weightInput.value === '') return;
      const value = Number(weightInput.value);
      if (!Number.isFinite(value)) return;
      configDraft.weights[id] = clampWeight(value);
      clearConfigError();
      updateConfigMetrics();
    });

    weightInput.addEventListener('change', () => {
      const value = weightInput.value === '' ? 0 : Number(weightInput.value);
      const normalized = Number.isFinite(value) ? clampWeight(value) : 0;
      configDraft.weights[id] = normalized;
      weightInput.value = String(normalized);
      clearConfigError();
      updateConfigMetrics();
    });

    configRows.set(id, { row, checkbox, weightInput, meta, effective });
    configList.append(row);
  }

  const configDialog = h(
    'dialog',
    {
      className: 'config-dialog',
      id: 'group-config-dialog',
      'aria-labelledby': 'config-title',
    },
    h(
      'form',
      {
        className: 'config-panel',
        novalidate: true,
        onSubmit: (event) => {
          event.preventDefault();
          applyGroupConfig();
        },
      },
      h(
        'header',
        { className: 'config-header' },
        h(
          'div',
          {},
          h('p', { className: 'eyebrow' }, 'DECK MIX'),
          h('h2', { className: 'config-title', id: 'config-title' }, '牌组配置'),
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'config-close',
            'aria-label': '关闭牌组配置',
            onClick: () => closeConfigDialog(),
          },
          '×',
        ),
      ),
      h(
        'div',
        { className: 'config-scroll' },
        h(
          'p',
          { className: 'config-copy' },
          '勾选要抽的牌组并设置权重。每次发牌都会按权重动态抽取，权重会自动折算为 100%；抽完的牌组会自动退出。',
        ),
        configList,
        configSummary,
        h(
          'p',
          { className: 'config-note' },
          '应用后从下一张牌开始生效。已经发出的牌不会回到牌堆，牌组配置会保留到下一局。',
        ),
        configError,
      ),
      h(
        'div',
        { className: 'config-actions' },
        h(
          'button',
          {
            type: 'button',
            className: 'config-action config-action--ghost',
            onClick: restoreDefaultConfig,
          },
          '恢复默认',
        ),
        h(
          'button',
          { type: 'submit', className: 'config-action config-action--apply' },
          '应用配置',
        ),
      ),
    ),
  );

  configDialog.addEventListener('close', () => {
    configError.hidden = true;
  });

  configDialog.addEventListener('click', (event) => {
    if (event.target === configDialog) closeConfigDialog();
  });

  const fullscreenStage = h('div', { className: 'card-fullscreen__stage' });
  const fullscreenHint = h(
    'p',
    { className: 'card-fullscreen__hint', id: 'fullscreen-hint' },
    '点击发牌 · 双击返回',
  );
  const fullscreenStatus = h('p', {
    className: 'sr-only',
    role: 'status',
    'aria-live': 'polite',
    'aria-atomic': 'true',
  });
  const fullscreenSurface = h(
    'div',
    { className: 'card-fullscreen__surface' },
    fullscreenStage,
    fullscreenHint,
    fullscreenStatus,
  );
  const fullscreenDialog = h(
    'dialog',
    {
      className: 'card-fullscreen',
      'aria-label': '全屏牌面',
      'aria-describedby': 'fullscreen-hint',
      tabindex: '-1',
    },
    fullscreenSurface,
    h(
      'button',
      {
        type: 'button',
        className: 'card-fullscreen__close',
        'aria-label': '退出全屏',
        onClick: () => closeFullscreen(),
      },
      '×',
    ),
  );

  const resetDialog = h(
    'dialog',
    { className: 'confirm-dialog', 'aria-labelledby': 'reset-dialog-title' },
    h(
      'form',
      { className: 'confirm-dialog__panel', method: 'dialog' },
      h('p', { className: 'eyebrow' }, 'SHUFFLE AGAIN'),
      h('h2', { className: 'confirm-dialog__title', id: 'reset-dialog-title' }, '重新洗牌？'),
      h(
        'p',
        { className: 'confirm-dialog__copy' },
        `这局已经发出的牌会清空，${session.total} 张牌全部回到牌堆；牌组配置会保留。`,
      ),
      h(
        'div',
        { className: 'dialog-actions' },
        h('button', { type: 'submit', value: 'cancel', className: 'dialog-button dialog-button--ghost' }, '先不了'),
        h('button', { type: 'submit', value: 'reset', className: 'dialog-button dialog-button--danger' }, '重新洗牌'),
      ),
    ),
  );

  resetDialog.addEventListener('close', () => {
    if (resetDialog.returnValue === 'reset') resetGame();
  });

  const heading = h(
    'h1',
    { id: 'game-title', className: 'game-title route-title', tabindex: '-1' },
    '妈妈咪呀',
  );

  const element = h(
    'main',
    { className: 'page game-page', 'aria-labelledby': 'game-title' },
    h(
      'nav',
      { className: 'game-topbar', 'aria-label': '游戏导航' },
      h(
        'a',
        { className: 'back-link', href: '#/' },
        h('span', { className: 'back-link__arrow', 'aria-hidden': 'true' }, '←'),
        h('span', {}, '游戏库'),
      ),
      h('div', { className: 'game-topbar__actions' }, resetButton, configButton),
    ),
    h(
      'header',
      { className: 'game-heading' },
      h('p', { className: 'eyebrow' }, `PARTY DECK · ${session.total} CARDS`),
      heading,
      h('p', { className: 'game-tagline' }, '抽一张，照着牌面来。'),
    ),
    h(
      'section',
      { className: 'game-table', 'aria-label': '牌桌' },
      h(
        'div',
        { className: 'deck-status' },
        h('span', { className: 'deck-mark', 'aria-hidden': 'true' }),
        h('span', {}, '可抽'),
        remainingValue,
        h('span', {}, '张'),
        h('span', { className: 'deck-status__tip' }, '双击牌面全屏'),
      ),
      cardStage,
      primaryButton,
      hint,
      h('p', { className: 'game-safety' }, DECK_NOTICE),
    ),
    status,
    resetDialog,
    configDialog,
    fullscreenDialog,
  );

  cardStage.addEventListener('click', handleCardStageClick);
  fullscreenSurface.addEventListener('click', handleFullscreenSurfaceClick);
  fullscreenDialog.addEventListener('keydown', handleFullscreenKeydown);
  fullscreenDialog.addEventListener('close', handleFullscreenClosed);

  function syncControls() {
    const exhausted = isExhausted(session);
    const available = activeRemaining(session);
    const needsConfig = !exhausted && available === 0;

    primaryButton.textContent = exhausted
      ? '重新洗牌'
      : needsConfig
        ? '调整牌组'
        : '发一张牌';
    primaryButton.classList.toggle('primary-button--restart', exhausted);
    primaryButton.classList.toggle('primary-button--configure', needsConfig);
    primaryButton.setAttribute('aria-disabled', String(locked));
    resetButton.hidden = session.drawn === 0 || exhausted;
    remainingValue.textContent = String(available);

    if (exhausted) {
      hint.textContent = `${session.total} 张牌已经发完，重新洗一局吧。`;
    } else if (needsConfig) {
      hint.textContent = '当前选中的牌组没有余牌，调整牌组后继续。';
    } else if (session.current === null) {
      hint.textContent = '点击发牌，看看这局的第一张。';
    } else {
      hint.textContent = '按牌面执行，准备好后再发下一张。';
    }
  }

  function createCurrentCardNode(animate) {
    const node = session.current ? createCardFront(session.current) : createCardBack();
    if (animate) node.classList.add('poker-card--enter');
    return node;
  }

  function renderFullscreenCard({ animate = false } = {}) {
    fullscreenStage.replaceChildren(createCurrentCardNode(animate));
  }

  function renderCurrent({ animate = false } = {}) {
    cardStage.replaceChildren(createCurrentCardNode(animate));
    if (fullscreenDialog.open) renderFullscreenCard({ animate });
  }

  function setLocked(nextLocked) {
    locked = nextLocked;
    primaryButton.setAttribute('aria-disabled', String(locked));
  }

  function stopLockTimer() {
    if (lockTimer !== null) {
      window.clearTimeout(lockTimer);
      lockTimer = null;
    }
  }

  function lockUntilDealAnimationEnds() {
    stopLockTimer();
    if (prefersReducedMotion()) {
      setLocked(false);
      return;
    }

    setLocked(true);
    lockTimer = window.setTimeout(() => {
      lockTimer = null;
      setLocked(false);
    }, DRAW_LOCK_MS);
  }

  function setStatus(message) {
    status.textContent = message;
    fullscreenStatus.textContent = message;
  }

  function announceCurrentCard() {
    if (!session.current) {
      setStatus(`牌堆已洗好，当前可抽 ${activeRemaining(session)} 张牌。`);
      return;
    }

    const content = session.current.content.trim();
    const remaining = activeRemaining(session);
    const ending = remaining > 0
      ? `当前可抽 ${remaining} 张。`
      : isExhausted(session)
        ? `${session.total} 张牌已全部发完。`
        : '当前选中的牌组已没有余牌。';
    setStatus(`已发出 ${cardLabel(session.current)}。${
      content ? `内容：${content}` : '牌面内容待补充'
    }。${ending}`);
  }

  function announceConfigApplied() {
    setStatus(`牌组配置已更新，当前可抽 ${activeRemaining(session)} 张。`);
  }

  function drawNextCard() {
    if (isExhausted(session) || activeRemaining(session) === 0) return null;

    const card = drawCard(session);
    if (!card) return null;

    renderCurrent({ animate: true });
    syncControls();
    announceCurrentCard();
    updateFullscreenHint();
    lockUntilDealAnimationEnds();
    return card;
  }

  function handlePrimaryAction() {
    if (locked) return;

    if (isExhausted(session)) {
      resetGame();
      return;
    }

    if (activeRemaining(session) === 0) {
      openConfigDialog();
      return;
    }

    drawNextCard();
  }

  function clearFullscreenTapTimer() {
    if (fullscreenTapTimer !== null) {
      window.clearTimeout(fullscreenTapTimer);
      fullscreenTapTimer = null;
    }
  }

  function updateFullscreenHint() {
    if (isExhausted(session)) {
      fullscreenHint.textContent = '牌已发完 · 双击返回';
    } else if (activeRemaining(session) === 0) {
      fullscreenHint.textContent = '当前牌组已无余牌 · 双击返回';
    } else {
      fullscreenHint.textContent = '点击发牌 · 双击返回';
    }
  }

  function openFullscreen() {
    if (fullscreenDialog.open) return;

    lastCardTapAt = 0;
    lastFullscreenTapAt = 0;
    clearFullscreenTapTimer();
    renderFullscreenCard();
    updateFullscreenHint();
    document.body.classList.add('is-card-fullscreen');

    if (typeof fullscreenDialog.showModal === 'function') {
      fullscreenDialog.showModal();
    } else {
      fullscreenDialog.setAttribute('open', '');
    }

    fullscreenDialog.focus({ preventScroll: true });
  }

  function handleFullscreenClosed() {
    clearFullscreenTapTimer();
    lastCardTapAt = 0;
    lastFullscreenTapAt = 0;
    document.body.classList.remove('is-card-fullscreen');
  }

  function closeFullscreen() {
    clearFullscreenTapTimer();
    lastFullscreenTapAt = 0;

    if (!fullscreenDialog.open) {
      handleFullscreenClosed();
      return;
    }

    if (typeof fullscreenDialog.close === 'function') {
      fullscreenDialog.close();
    } else {
      fullscreenDialog.removeAttribute('open');
      handleFullscreenClosed();
    }
  }

  function handleCardStageClick(event) {
    if (fullscreenDialog.open) return;

    const target = event.target;
    if (!(target instanceof Element) || !target.closest('.poker-card')) return;

    const now = performance.now();
    if (now - lastCardTapAt <= DOUBLE_TAP_MS) {
      lastCardTapAt = 0;
      openFullscreen();
      return;
    }

    lastCardTapAt = now;
  }

  function drawFromFullscreen() {
    clearFullscreenTapTimer();
    lastFullscreenTapAt = 0;

    if (isExhausted(session) || activeRemaining(session) === 0) {
      updateFullscreenHint();
      return;
    }

    drawNextCard();
  }

  function handleFullscreenSurfaceClick() {
    const now = performance.now();

    if (now - lastFullscreenTapAt <= DOUBLE_TAP_MS) {
      lastFullscreenTapAt = 0;
      clearFullscreenTapTimer();
      closeFullscreen();
      return;
    }

    lastFullscreenTapAt = now;
    clearFullscreenTapTimer();
    fullscreenTapTimer = window.setTimeout(() => {
      fullscreenTapTimer = null;
      lastFullscreenTapAt = 0;
      drawFromFullscreen();
    }, DOUBLE_TAP_MS);
  }

  function handleFullscreenKeydown(event) {
    if (event.target !== fullscreenDialog) return;

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      drawFromFullscreen();
    }
  }

  function requestReset() {
    if (session.drawn === 0) return;

    if (typeof resetDialog.showModal !== 'function') {
      if (
        window.confirm(
          `重新洗牌？这局已经发出的牌会清空，${session.total} 张牌全部回到牌堆；牌组配置会保留。`,
        )
      ) {
        resetGame();
      }
      return;
    }

    resetDialog.returnValue = 'cancel';
    resetDialog.showModal();
  }

  function resetGame() {
    stopLockTimer();
    setLocked(false);
    resetSession(session);
    renderCurrent();
    syncControls();
    setStatus(`已重新洗牌，${session.total} 张牌全部回到牌堆。`);
  }

  function clearConfigError() {
    configError.hidden = true;
    configError.textContent = '';
  }

  function showConfigError(message) {
    configError.textContent = message;
    configError.hidden = false;
  }

  function updateConfigMetrics() {
    const probabilities = calculateGroupProbabilities(configDraft, configRemaining);
    let selected = 0;
    let drawable = 0;

    for (const id of GROUP_IDS) {
      const controls = configRows.get(id);
      const enabled = configDraft.enabled[id];
      const count = configRemaining[id];

      if (enabled) {
        selected += 1;
        if (configDraft.weights[id] > 0) drawable += count;
      }

      controls.row.classList.toggle('is-off', !enabled);
      controls.row.classList.toggle('is-empty', count === 0);
      controls.effective.textContent = `抽中 ${formatChance(probabilities[id])}`;
      controls.weightInput.disabled = !enabled;
    }

    configSummary.textContent = `已选 ${selected} 组 · 可抽 ${drawable} 张`;
  }

  function syncConfigControls() {
    for (const id of GROUP_IDS) {
      const controls = configRows.get(id);
      const group = CARD_GROUPS[id];
      const remaining = configRemaining[id];

      controls.checkbox.checked = configDraft.enabled[id];
      controls.weightInput.value = String(configDraft.weights[id]);
      controls.weightInput.disabled = !configDraft.enabled[id];
      controls.meta.textContent = `${group.code} 组 · 剩余 ${remaining} 张`;
    }

    updateConfigMetrics();
  }

  function openConfigDialog() {
    configDraft = normalizeGroupConfig(session.config);
    configRemaining = remainingByGroup(session);
    clearConfigError();
    syncConfigControls();
    configDialog.querySelector('.config-scroll')?.scrollTo({ top: 0 });

    if (typeof configDialog.showModal !== 'function') {
      configDialog.setAttribute('open', '');
      return;
    }

    configDialog.returnValue = '';
    configDialog.showModal();
  }

  function closeConfigDialog() {
    if (typeof configDialog.close === 'function') {
      configDialog.close();
    } else {
      configDialog.removeAttribute('open');
    }
  }

  function restoreDefaultConfig() {
    configDraft = createDefaultGroupConfig();
    clearConfigError();
    syncConfigControls();
  }

  function applyGroupConfig() {
    const config = normalizeGroupConfig(configDraft);

    if (!hasEnabledWeight(config)) {
      showConfigError('至少勾选一个牌组，并把权重设为 1–100。');
      return;
    }

    setSessionConfig(session, config);
    saveStoredGroupConfig(session.config);
    closeConfigDialog();
    syncControls();
    announceConfigApplied();
  }

  renderCurrent();
  syncControls();
  if (session.current) {
    announceCurrentCard();
  } else {
    syncConfigControls();
    setStatus(`牌堆已洗好，当前可抽 ${activeRemaining(session)} 张牌。`);
  }

  return {
    element,
    heading,
    destroy() {
      stopLockTimer();
      clearFullscreenTapTimer();
      if (fullscreenDialog.open) closeFullscreen();
      handleFullscreenClosed();
      if (resetDialog.open) resetDialog.close();
      if (configDialog.open) configDialog.close();
    },
  };
}
