import { h } from '../../lib/dom.js';
import { formatPercent } from './odds.js';
import { OPEN_RANGES, OPEN_RANGE_META } from './open-ranges.js';

const GRID_RANKS = Object.freeze([
  'A',
  'K',
  'Q',
  'J',
  'T',
  '9',
  '8',
  '7',
  '6',
  '5',
  '4',
  '3',
  '2',
]);

const ACTION_ORDER = Object.freeze(['raise', 'call', 'fold']);
const ACTION_COLORS = Object.freeze({
  raise: '#f03c3c',
  call: '#5ab966',
  fold: '#3d7cb8',
});

function percentFromHundred(percent) {
  return formatPercent(percent / 100);
}

function actionLabel(position, action) {
  if (action === 'raise') return position.raiseLabel;
  if (action === 'call') return position.callLabel ?? 'Call';
  return 'Fold';
}

function actionDescription(position, actions) {
  return ACTION_ORDER
    .filter((action) => actions[action] > 0)
    .map((action) => `${actionLabel(position, action)} ${percentFromHundred(actions[action])}`)
    .join('，');
}

function gradientFor(actions) {
  const active = ACTION_ORDER.filter((action) => actions[action] > 0);
  const total = active.reduce((sum, action) => sum + actions[action], 0);

  if (total <= 0) return '';

  let cursor = 0;
  const stops = active.map((action, index) => {
    const start = cursor;
    const end = index === active.length - 1
      ? 100
      : cursor + (actions[action] / total) * 100;

    cursor = end;
    return `${ACTION_COLORS[action]} ${start.toFixed(2)}% ${end.toFixed(2)}%`;
  });

  return `linear-gradient(to right, ${stops.join(', ')})`;
}

function handForCell(row, column) {
  const rowRank = GRID_RANKS[row];
  const columnRank = GRID_RANKS[column];

  if (row === column) return `${rowRank}${rowRank}`;
  if (row < column) return `${rowRank}${columnRank}s`;
  return `${columnRank}${rowRank}o`;
}

function createLegend(position) {
  const actions = ACTION_ORDER.filter((action) => {
    const total = position.totals[action];
    return total > 0;
  });

  return h(
    'div',
    { className: 'open-ranges__legend', 'aria-label': '颜色说明' },
    ...actions.map((action) =>
      h(
        'span',
        { className: 'open-ranges__legend-item' },
        h('i', {
          className: 'open-ranges__legend-dot',
          style: `background: ${ACTION_COLORS[action]}`,
          'aria-hidden': 'true',
        }),
        actionLabel(position, action),
      ),
    ),
  );
}

function createSummary(position) {
  const stats = ACTION_ORDER
    .filter((action) => position.totals[action] > 0)
    .map((action) =>
      h(
        'div',
        {
          className: `open-ranges__stat open-ranges__stat--${action}`,
        },
        h('span', { className: 'open-ranges__stat-label' }, actionLabel(position, action)),
        h(
          'strong',
          { className: 'open-ranges__stat-value' },
          percentFromHundred(position.totals[action]),
        ),
        h(
          'span',
          { className: 'open-ranges__stat-note' },
          `${position.combos[action].toFixed(1)} combos`,
        ),
      ),
    );

  return h('div', { className: 'open-ranges__summary' }, ...stats);
}

function createGrid(position) {
  const cells = [];

  for (let row = 0; row < GRID_RANKS.length; row += 1) {
    for (let column = 0; column < GRID_RANKS.length; column += 1) {
      const hand = handForCell(row, column);
      const actions = position.hands[hand];

      if (!actions) {
        throw new Error(`Missing hand ${hand} for ${position.label}`);
      }

      const detail = actionDescription(position, actions);
      const label = `${hand}：${detail}`;

      cells.push(
        h(
          'span',
          {
            className: 'open-ranges__cell',
            role: 'img',
            'aria-label': label,
            title: label,
            style: `background-image: ${gradientFor(actions)}`,
          },
          hand,
        ),
      );
    }
  }

  return h(
    'div',
    {
      className: 'open-ranges__grid',
      role: 'group',
      'aria-label': `${position.label} 的 13×13 Open 范围图`,
    },
    ...cells,
  );
}

function createPanel(position) {
  return h(
    'section',
    {
      className: 'open-ranges__panel',
      id: `open-range-panel-${position.id}`,
      'aria-label': `${position.label} 的 Open 范围`,
    },
    createSummary(position),
    createLegend(position),
    createGrid(position),
    h(
      'p',
      { className: 'open-ranges__panel-note' },
      position.id === 'sb'
        ? 'SB 的 Call 是 limp / complete；Open 为加注到 3.5bb。'
        : `Open 为加注到 ${position.raiseSize}bb。`,
    ),
  );
}

function createTabs(activeId, onSelect) {
  const buttons = new Map();

  const list = h(
    'div',
    { className: 'open-ranges__tabs', role: 'group', 'aria-label': '选择位置' },
    ...OPEN_RANGES.map((position) => {
      const button = h(
        'button',
        {
          type: 'button',
          className: 'open-ranges__tab',
          'aria-pressed': String(position.id === activeId),
          disabled: !position.available,
          'aria-label': position.available
            ? `${position.label} Open 范围`
            : `${position.label}，数据缺失`,
          onClick: () => onSelect(position.id),
        },
        position.label,
      );

      buttons.set(position.id, button);
      return button;
    }),
  );

  return { element: list, buttons };
}

/**
 * @returns {HTMLAnchorElement}
 */
export function createOpenRangesLink() {
  const available = OPEN_RANGES.filter((position) => position.available);
  const preview = available
    .map((position) => `${position.label} ${percentFromHundred(position.totals.raise)}`)
    .join(' · ');

  return h(
    'a',
    {
      className: 'open-ranges-link',
      href: '#/game/texas-holdem/open',
    },
    h(
      'span',
      { className: 'open-ranges-link__copy' },
      h('span', { className: 'eyebrow' }, 'PREFLOP OPEN'),
      h('strong', { className: 'open-ranges-link__title' }, '翻前 Open 范围'),
      h('span', { className: 'open-ranges-link__meta' }, preview),
    ),
    h('span', { className: 'open-ranges-link__arrow', 'aria-hidden': 'true' }, '→'),
  );
}

/**
 * @returns {{ element: HTMLElement, heading: HTMLElement }}
 */
export function createOpenRangesContent() {
  const heading = h(
    'h1',
    {
      className: 'open-ranges__title route-title',
      id: 'open-ranges-title',
      tabindex: '-1',
    },
    '翻前 Open 范围',
  );

  const firstAvailable = OPEN_RANGES.find((position) => position.available);
  let activeId = firstAvailable.id;
  let activePanel = createPanel(firstAvailable);
  const panelHost = h('div', { className: 'open-ranges__panels' }, activePanel);

  const tabs = createTabs(activeId, (id) => {
    const next = OPEN_RANGES.find((position) => position.id === id);
    if (!next?.available) return;

    activeId = id;
    activePanel = createPanel(next);
    panelHost.replaceChildren(activePanel);

    for (const [positionId, button] of tabs.buttons) {
      button.setAttribute('aria-pressed', String(positionId === activeId));
    }
  });

  const missing = OPEN_RANGES.filter((position) => !position.available);
  const missingNote = missing.length > 0
    ? h(
        'p',
        { className: 'open-ranges__missing' },
        `${missing.map((position) => position.label).join('、')} 数据缺失：${missing[0].reason}`,
      )
    : null;

  const element = h(
    'div',
    { className: 'open-ranges' },
    h(
      'header',
      { className: 'open-ranges__header' },
      h('p', { className: 'eyebrow' }, 'PREFLOP · 6MAX CASH'),
      heading,
      h(
        'p',
        { className: 'open-ranges__meta' },
        `6max · ${OPEN_RANGE_META.stack}bb · ${OPEN_RANGE_META.stakes} · ${OPEN_RANGE_META.style}`,
      ),
      h(
        'p',
        { className: 'open-ranges__lede' },
        '每个位置第一手入池时，各手牌加注、跟注和平跟的频率。',
      ),
    ),
    tabs.element,
    panelHost,
    h(
      'p',
      { className: 'open-ranges__note' },
      'SB 的 Call 是 limp / complete。BB 不是 open 位置。',
    ),
    h(
      'p',
      { className: 'open-ranges__note' },
      '数据来源：本地保存的 GTOWizard 6max General 100bb NL25 页面快照。',
    ),
    missingNote,
  );

  return { element, heading };
}
