import { h } from '../../lib/dom.js';
import {
  CARDS,
  DEFAULT_DUEL,
  DUEL_PRESETS,
  PICKER_CARDS,
  describeHolding,
  displayRank,
  headsUpEquity,
} from './duel.js';
import { formatPercent } from './odds.js';

const PLAYER_NAMES = Object.freeze(['玩家 A', '玩家 B']);
const POSITION_NAMES = Object.freeze(['第一张', '第二张']);

function sectionHead() {
  return h(
    'div',
    { className: 'holdem-section-head' },
    h('p', { className: 'eyebrow' }, 'HEADS-UP'),
    h('h2', { className: 'holdem-section-title', id: 'duel-title' }, '1v1 胜率对比'),
    h(
      'p',
      { className: 'holdem-section-copy' },
      '每人各选两张底牌，翻牌前比一次。固定四张手牌后，逐一计算全部 1,712,304 种公共牌。',
    ),
  );
}

function cardFace(card) {
  return h(
    'span',
    {
      className: `duel-card${card.red ? ' duel-card--red' : ''}`,
      'aria-hidden': 'true',
    },
    card.label,
  );
}

function formatCount(value) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * @returns {{ element: HTMLElement, destroy: () => void }}
 */
export function createDuelSection() {
  let handA = [...DEFAULT_DUEL.holeA];
  let handB = [...DEFAULT_DUEL.holeB];
  let activeSlot = 0;
  let calculateTimer = null;

  const slotButtons = [];

  for (let slot = 0; slot < 4; slot += 1) {
    slotButtons.push(
      h('button', {
        type: 'button',
        className: 'duel-slot',
        'aria-haspopup': 'dialog',
        'aria-controls': 'duel-picker',
        onClick: () => openPicker(slot),
      }),
    );
  }

  const handACards = h(
    'div',
    { className: 'duel-hand__cards' },
    slotButtons[0],
    slotButtons[1],
  );
  const handBCards = h(
    'div',
    { className: 'duel-hand__cards' },
    slotButtons[2],
    slotButtons[3],
  );
  const notationA = h('span', { className: 'duel-hand__notation' });
  const notationB = h('span', { className: 'duel-hand__notation' });

  const panelA = h(
    'article',
    { className: 'duel-hand duel-hand--a', 'aria-label': '玩家 A 的手牌' },
    h(
      'header',
      { className: 'duel-hand__head' },
      h('span', { className: 'duel-hand__player' }, PLAYER_NAMES[0]),
      notationA,
    ),
    handACards,
  );
  const panelB = h(
    'article',
    { className: 'duel-hand duel-hand--b', 'aria-label': '玩家 B 的手牌' },
    h(
      'header',
      { className: 'duel-hand__head' },
      h('span', { className: 'duel-hand__player' }, PLAYER_NAMES[1]),
      notationB,
    ),
    handBCards,
  );

  const chooseButton = h(
    'button',
    {
      type: 'button',
      className: 'duel-action duel-action--primary',
      onClick: () => openPicker(firstEmptySlot()),
    },
    '选择手牌',
  );
  const swapButton = h(
    'button',
    {
      type: 'button',
      className: 'duel-action',
      onClick: swapHands,
    },
    '交换',
  );
  const clearButton = h(
    'button',
    {
      type: 'button',
      className: 'duel-action',
      onClick: clearHands,
    },
    '清空',
  );

  const presetButtons = DUEL_PRESETS.map((preset) =>
    h(
      'button',
      {
        type: 'button',
        className: 'duel-preset',
        'aria-label': `示例对局：${preset.label}`,
        onClick: () => applyPreset(preset),
      },
      preset.label,
    ),
  );

  const resultStatus = h('p', {
    className: 'duel-result__status',
  });
  const announcement = h('p', {
    className: 'sr-only',
    role: 'status',
    'aria-live': 'polite',
    'aria-atomic': 'true',
  });

  const equityA = h('strong', { className: 'duel-score__value' });
  const equityB = h('strong', { className: 'duel-score__value' });
  const barA = h('span', { className: 'duel-bar__segment duel-bar__segment--a' });
  const barB = h('span', { className: 'duel-bar__segment duel-bar__segment--b' });
  const detail = h('p', { className: 'duel-scoreboard__detail' });
  const method = h('p', { className: 'duel-scoreboard__method' });

  const scoreboard = h(
    'div',
    { className: 'duel-scoreboard', hidden: true },
    h(
      'div',
      { className: 'duel-scoreboard__head' },
      h('span', { className: 'duel-scoreboard__label' }, '翻牌前权益胜率'),
      h('span', { className: 'duel-scoreboard__split' }, '平局各算一半'),
    ),
    h(
      'div',
      { className: 'duel-scoreboard__scores' },
      h(
        'div',
        { className: 'duel-score duel-score--a' },
        h('span', { className: 'duel-score__player' }, PLAYER_NAMES[0]),
        equityA,
      ),
      h(
        'div',
        { className: 'duel-score duel-score--b' },
        h('span', { className: 'duel-score__player' }, PLAYER_NAMES[1]),
        equityB,
      ),
    ),
    h('div', { className: 'duel-bar', 'aria-hidden': 'true' }, barA, barB),
    detail,
    method,
  );

  const pickerTitle = h('h3', {
    className: 'duel-picker__title',
    id: 'duel-picker-title',
    tabindex: '-1',
  });
  const pickerHint = h('p', { className: 'duel-picker__hint' });
  const pickerButtons = new Map();
  const pickerGrid = h('div', {
    className: 'duel-picker__grid',
    'aria-label': '52 张牌',
  });

  for (const card of PICKER_CARDS) {
    const button = h(
      'button',
      {
        type: 'button',
        className: `duel-pick${card.red ? ' duel-pick--red' : ''}`,
        'aria-label': `${card.suitName} ${displayRank(card.rank)}`,
        onClick: () => chooseCard(card.id),
      },
      h('span', { 'aria-hidden': 'true' }, card.label),
    );

    pickerButtons.set(card.id, button);
    pickerGrid.append(button);
  }

  const pickerClose = h(
    'button',
    {
      type: 'button',
      className: 'duel-picker__close',
      'aria-label': '关闭选牌',
      onClick: () => closePicker(),
    },
    '×',
  );

  const dialog = h(
    'dialog',
    {
      className: 'duel-picker',
      id: 'duel-picker',
      'aria-labelledby': 'duel-picker-title',
    },
    h(
      'div',
      { className: 'duel-picker__panel' },
      h(
        'header',
        { className: 'duel-picker__head' },
        h(
          'div',
          {},
          h('p', { className: 'eyebrow' }, 'PICK A CARD'),
          pickerTitle,
        ),
        pickerClose,
      ),
      pickerHint,
      pickerGrid,
    ),
  );

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closePicker();
  });

  const section = h(
    'section',
    { className: 'holdem-section duel-section', 'aria-labelledby': 'duel-title' },
    sectionHead(),
    h(
      'div',
      { className: 'duel' },
      h(
        'div',
        { className: 'duel-hands' },
        panelA,
        h('span', { className: 'duel-vs', 'aria-hidden': 'true' }, 'VS'),
        panelB,
      ),
      h('div', { className: 'duel-actions' }, chooseButton, swapButton, clearButton),
      h(
        'div',
        { className: 'duel-presets' },
        h('span', { className: 'duel-presets__label' }, '示例'),
        ...presetButtons,
      ),
      h('div', { className: 'duel-result' }, resultStatus, scoreboard),
      h(
        'p',
        { className: 'holdem-footnote' },
        '点击任意牌面可以更换。主胜率把平局各算一半；同为 AA 或 KK，具体花色不同，结果也会变化。',
      ),
      announcement,
    ),
    dialog,
  );

  function getSlot(slot) {
    return slot < 2 ? handA[slot] : handB[slot - 2];
  }

  function setSlot(slot, cardId) {
    if (slot < 2) handA[slot] = cardId;
    else handB[slot - 2] = cardId;
  }

  function isUsed(cardId) {
    return handA.includes(cardId) || handB.includes(cardId);
  }

  function firstEmptySlot() {
    for (let slot = 0; slot < 4; slot += 1) {
      if (getSlot(slot) === null) return slot;
    }

    return 0;
  }

  function allCardsChosen() {
    return handA.every((cardId) => cardId !== null) && handB.every((cardId) => cardId !== null);
  }

  function playerOf(slot) {
    return slot < 2 ? 0 : 1;
  }

  function positionOf(slot) {
    return slot % 2;
  }

  function renderSlots() {
    for (let slot = 0; slot < 4; slot += 1) {
      const cardId = getSlot(slot);
      const button = slotButtons[slot];
      const player = PLAYER_NAMES[playerOf(slot)];
      const position = POSITION_NAMES[positionOf(slot)];
      const card = cardId === null ? null : CARDS[cardId];

      button.replaceChildren(
        card
          ? cardFace(card)
          : h(
              'span',
              { className: 'duel-slot__empty', 'aria-hidden': 'true' },
              h('span', {}, '＋'),
              h('span', { className: 'duel-slot__empty-label' }, '选牌'),
            ),
      );
      button.classList.toggle('duel-slot--filled', Boolean(card));
      button.setAttribute(
        'aria-label',
        card
          ? `${player}，${position}，${card.suitName}${displayRank(card.rank)}，点击更换`
          : `${player}，${position}，未选择，点击选择`,
      );
    }

    notationA.textContent = handA.every((cardId) => cardId !== null)
      ? describeHolding(handA)
      : '—';
    notationB.textContent = handB.every((cardId) => cardId !== null)
      ? describeHolding(handB)
      : '—';

    chooseButton.textContent = allCardsChosen() ? '更换手牌' : '选择手牌';

    const hasAnyCard = [...handA, ...handB].some((cardId) => cardId !== null);
    swapButton.disabled = !hasAnyCard;
    clearButton.disabled = !hasAnyCard;
  }

  function clearResult() {
    resultStatus.hidden = false;
    resultStatus.textContent = '选好四张牌后，会自动计算翻牌前胜率。';
    scoreboard.hidden = true;
  }

  function cancelCalculation() {
    if (calculateTimer !== null) {
      window.clearTimeout(calculateTimer);
      calculateTimer = null;
    }
  }

  function scheduleCalculation({ announce = true } = {}) {
    cancelCalculation();

    if (!allCardsChosen()) {
      clearResult();
      return;
    }

    resultStatus.hidden = false;
    resultStatus.textContent = '正在枚举全部公共牌…';
    scoreboard.hidden = true;

    calculateTimer = window.setTimeout(() => {
      calculateTimer = null;

      try {
        const result = headsUpEquity(handA, handB);

        resultStatus.hidden = true;
        scoreboard.hidden = false;
        equityA.textContent = formatPercent(result.equityA);
        equityB.textContent = formatPercent(result.equityB);
        barA.style.width = `${result.equityA * 100}%`;
        barB.style.width = `${result.equityB * 100}%`;
        detail.textContent = `A 胜 ${formatPercent(result.winA)} · 平局 ${formatPercent(result.tie)} · B 胜 ${formatPercent(result.winB)}`;
        method.textContent = `已枚举 ${formatCount(result.total)} 种公共牌；平局按各一半计入权益。`;

        if (announce) {
          announcement.textContent = `${PLAYER_NAMES[0]} ${formatPercent(result.equityA)}，${PLAYER_NAMES[1]} ${formatPercent(result.equityB)}。A 胜 ${formatPercent(result.winA)}，平局 ${formatPercent(result.tie)}，B 胜 ${formatPercent(result.winB)}。`;
        }
      } catch (error) {
        resultStatus.hidden = false;
        resultStatus.textContent = '这两手牌无法计算，请重新选择没有重复的四张牌。';
        scoreboard.hidden = true;
        announcement.textContent = '这两手牌无法计算，请重新选择没有重复的四张牌。';
      }
    }, 30);
  }

  function updatePicker() {
    const position = POSITION_NAMES[positionOf(activeSlot)];
    const playerLetter = playerOf(activeSlot) === 0 ? 'A' : 'B';
    const currentCard = getSlot(activeSlot);
    const chosenCount = [handA, handB]
      .flat()
      .filter((cardId) => cardId !== null).length;

    pickerTitle.textContent = `为玩家 ${playerLetter} 选择${position}牌`;
    pickerHint.textContent = currentCard === null
      ? `已选 ${chosenCount} / 4 张。点击一张牌继续，已选中的牌会变灰。`
      : `当前正在更换${position}牌。点击一张新牌替换，已选中的牌会变灰。`;

    for (const [cardId, button] of pickerButtons) {
      button.disabled = isUsed(cardId);
    }
  }

  function openPicker(slot) {
    activeSlot = slot;
    updatePicker();

    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }

    pickerTitle.focus({ preventScroll: true });
  }

  function closePicker() {
    if (!dialog.hasAttribute('open')) return;

    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }

  function chooseCard(cardId) {
    if (isUsed(cardId)) return;

    setSlot(activeSlot, cardId);
    renderSlots();
    scheduleCalculation();

    const nextSlot = firstEmptySlot();

    if (nextSlot === 0 && allCardsChosen()) {
      closePicker();
      return;
    }

    activeSlot = nextSlot;
    updatePicker();
    pickerTitle.focus({ preventScroll: true });
  }

  function applyPreset(preset) {
    handA = [...preset.holeA];
    handB = [...preset.holeB];
    activeSlot = 0;
    renderSlots();
    scheduleCalculation();
    closePicker();
  }

  function swapHands() {
    [handA, handB] = [handB, handA];
    closePicker();
    renderSlots();
    scheduleCalculation();
  }

  function clearHands() {
    handA = [null, null];
    handB = [null, null];
    activeSlot = 0;
    closePicker();
    renderSlots();
    scheduleCalculation({ announce: false });
    announcement.textContent = '已清空手牌。';
  }

  renderSlots();
  scheduleCalculation({ announce: false });

  return {
    element: section,
    destroy() {
      cancelCalculation();
      closePicker();
    },
  };
}
