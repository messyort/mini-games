import { h } from '../../lib/dom.js';
import { createDuelSection } from './duel-view.js';
import { createOpenRangesLink } from './open-ranges-view.js';
import { createRulesLink } from './rules-view.js';
import {
  METHOD_NOTES,
  OUTS_PRESETS,
  PAGE_COPY,
  POCKET_PAIR_FLOP_ROWS,
  QUICK_STATS,
  RIVER_ROWS,
  SOURCE_CHECKED_AT,
  SOURCES,
  STARTING_HAND_COPY,
  SUITED_FLOP_COPY,
  UNPAIRED_FLOP_ROWS,
} from './content.js';
import {
  OUTS_STREETS,
  PAIR_RANKS,
  SEVEN_CARD_HANDS,
  formatPercent,
  higherRanks,
  outsChance,
  overcardChance,
  pairLabel,
} from './odds.js';

function sectionHeader(id, eyebrow, title, copy) {
  return h(
    'div',
    { className: 'holdem-section-head' },
    h('p', { className: 'eyebrow' }, eyebrow),
    h('h2', { className: 'holdem-section-title', id }, title),
    copy ? h('p', { className: 'holdem-section-copy' }, copy) : null,
  );
}

function createQuickStats() {
  return h(
    'section',
    { className: 'holdem-section', 'aria-labelledby': 'holdem-quick-title' },
    sectionHeader('holdem-quick-title', 'QUICK READ', '四个最常查的数字'),
    h(
      'div',
      { className: 'holdem-stat-grid' },
      ...QUICK_STATS.map((stat) =>
        h(
          'article',
          { className: 'holdem-stat' },
          h('p', { className: 'holdem-stat__eyebrow' }, stat.eyebrow),
          h('strong', { className: 'holdem-stat__value' }, stat.value),
          h('h3', { className: 'holdem-stat__title' }, stat.title),
          h('p', { className: 'holdem-stat__note' }, stat.note),
        ),
      ),
    ),
  );
}

function createFlopTable({ eyebrow, title, example, rows, caption }) {
  return h(
    'article',
    { className: 'holdem-panel' },
    h(
      'header',
      { className: 'holdem-panel__head' },
      h('p', { className: 'holdem-panel__kicker' }, eyebrow),
      h('h3', { className: 'holdem-panel__title' }, title),
      h('p', { className: 'holdem-panel__example' }, example),
    ),
    h(
      'table',
      { className: 'holdem-table' },
      h('caption', { className: 'sr-only' }, caption),
      h(
        'thead',
        {},
        h(
          'tr',
          {},
          h('th', { scope: 'col' }, '翻牌成牌'),
          h('th', { scope: 'col' }, '概率'),
        ),
      ),
      h(
        'tbody',
        {},
        ...rows.map((row) =>
          h(
            'tr',
            { className: row.hint ? 'holdem-table__row--lead' : null },
            h(
              'th',
              { scope: 'row' },
              h('span', { className: 'holdem-table__label' }, row.label),
              row.hint
                ? h('span', { className: 'holdem-table__hint' }, row.hint)
                : null,
            ),
            h('td', { className: 'holdem-table__value' }, row.value),
          ),
        ),
      ),
    ),
  );
}

function createFlopSection() {
  return h(
    'section',
    { className: 'holdem-section', 'aria-labelledby': 'holdem-flop-title' },
    sectionHeader(
      'holdem-flop-title',
      'THE FLOP',
      '翻牌成牌',
      '已知两张底牌，翻牌发出 3 张公共牌。数字按标准 52 张牌计算。',
    ),
    h(
      'div',
      { className: 'holdem-panel-grid' },
      createFlopTable({
        eyebrow: 'UNPAIRED',
        title: '非对子底牌',
        example: '例如 A♠ K♦',
        rows: UNPAIRED_FLOP_ROWS,
        caption: '非对子底牌在翻牌做出各种牌型的概率',
      }),
      createFlopTable({
        eyebrow: 'POCKET PAIR',
        title: '口袋对子',
        example: '例如 Q♠ Q♥',
        rows: POCKET_PAIR_FLOP_ROWS,
        caption: '口袋对子在翻牌做出各种牌型的概率',
      }),
    ),
    h(
      'p',
      { className: 'holdem-footnote' },
      `同花底牌（如 A♠ K♠）翻牌直接成同花的概率是 ${SUITED_FLOP_COPY}%（含同花顺）。`,
    ),
    h(
      'p',
      { className: 'holdem-footnote' },
      '“至少一张底牌配对”统计的是翻牌是否出现底牌点数，所以 32.4% 里已经包含两对、三条等更强牌型；也正因如此，它会高于只算一对的数字。',
    ),
  );
}

function createRiverSection() {
  return h(
    'section',
    { className: 'holdem-section', 'aria-labelledby': 'holdem-river-title' },
    sectionHeader(
      'holdem-river-title',
      'BY THE RIVER',
      '五张公共牌发完',
      '如果把转牌和河牌都发完，成牌机会会变成这些数字。',
    ),
    h(
      'article',
      { className: 'holdem-panel' },
      h(
        'header',
        { className: 'holdem-panel__head' },
        h('p', { className: 'holdem-panel__kicker' }, 'FIVE BOARD CARDS'),
        h('h3', { className: 'holdem-panel__title' }, '到河牌'),
        h('p', { className: 'holdem-panel__example' }, '共 5 张公共牌'),
      ),
      h(
        'table',
        { className: 'holdem-table' },
        h('caption', { className: 'sr-only' }, '到河牌时各种成牌事件的概率'),
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            h('th', { scope: 'col' }, '成牌事件'),
            h('th', { scope: 'col' }, '概率'),
          ),
        ),
        h(
          'tbody',
          {},
          ...RIVER_ROWS.map((row) =>
            h(
              'tr',
              { className: 'holdem-table__row--lead' },
              h(
                'th',
                { scope: 'row' },
                h('span', { className: 'holdem-table__label' }, row.label),
                row.hint
                  ? h('span', { className: 'holdem-table__hint' }, row.hint)
                  : null,
              ),
              h('td', { className: 'holdem-table__value' }, row.value),
            ),
          ),
        ),
      ),
    ),
  );
}

function createOvercardSection() {
  const pairCards = h('div', { className: 'holdem-mini-cards', 'aria-hidden': 'true' });
  const pairName = h('strong', { className: 'holdem-overcard__name' });
  const higher = h('p', { className: 'holdem-overcard__higher' });
  const flopValue = h('strong', { className: 'holdem-meter__value' });
  const riverValue = h('strong', { className: 'holdem-meter__value' });
  const flopFill = h('span', { className: 'holdem-meter__fill' });
  const riverFill = h('span', { className: 'holdem-meter__fill' });
  const announcement = h('p', {
    className: 'sr-only',
    role: 'status',
    'aria-live': 'polite',
    'aria-atomic': 'true',
  });
  const rankButtons = new Map();

  const rankGrid = h('div', {
    className: 'holdem-rank-grid',
    role: 'group',
    'aria-label': '选择口袋对子点数',
  });

  for (const rank of PAIR_RANKS) {
    const label = pairLabel(rank);
    const button = h(
      'button',
      {
        type: 'button',
        className: 'holdem-rank-button',
        'aria-label': `${label} 口袋对子`,
        'aria-pressed': 'false',
        onClick: () => updateOvercard(rank),
      },
      label,
    );

    rankButtons.set(rank, button);
    rankGrid.append(button);
  }

  const fullRows = PAIR_RANKS.map((rank) => {
    const label = pairLabel(rank);
    return h(
      'tr',
      {},
      h('th', { scope: 'row' }, label),
      h('td', { className: 'holdem-table__value' }, formatPercent(overcardChance(rank, 3))),
      h('td', { className: 'holdem-table__value' }, formatPercent(overcardChance(rank, 5))),
    );
  });

  function updateOvercard(rank, announce = true) {
    const label = pairLabel(rank);
    const rankText = label.charAt(0);
    const overcards = higherRanks(rank).map((item) => (item === 'T' ? '10' : item));

    for (const [candidate, button] of rankButtons) {
      button.setAttribute('aria-pressed', String(candidate === rank));
    }

    pairCards.replaceChildren(
      h('span', { className: 'holdem-mini-card' }, `${rankText}♠`),
      h('span', { className: 'holdem-mini-card holdem-mini-card--red' }, `${rankText}♥`),
    );
    pairName.textContent = label;
    higher.textContent = overcards.length > 0
      ? `可能盖帽的点数：${overcards.join('、')}`
      : '没有更高的点数';

    const flop = overcardChance(rank, 3);
    const river = overcardChance(rank, 5);

    flopValue.textContent = formatPercent(flop);
    riverValue.textContent = formatPercent(river);
    flopFill.style.width = `${flop * 100}%`;
    riverFill.style.width = `${river * 100}%`;

    if (announce) {
      announcement.textContent = `${label}：翻牌被盖帽 ${formatPercent(flop)}，到河牌被盖帽 ${formatPercent(river)}。`;
    }
  }

  const fullTable = h(
    'details',
    { className: 'holdem-disclosure holdem-overcard__all' },
    h(
      'summary',
      { className: 'holdem-disclosure__summary' },
      h('span', { className: 'holdem-disclosure__title' }, '查看全部 13 档'),
    ),
    h(
      'div',
      { className: 'holdem-disclosure__body' },
      h(
        'table',
        { className: 'holdem-table holdem-table--compact' },
        h('caption', { className: 'sr-only' }, '所有口袋对子被高牌盖帽的概率'),
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            h('th', { scope: 'col' }, '对子'),
            h('th', { scope: 'col' }, '翻牌'),
            h('th', { scope: 'col' }, '到河牌'),
          ),
        ),
        h('tbody', {}, ...fullRows),
      ),
    ),
  );

  const section = h(
    'section',
    { className: 'holdem-section', 'aria-labelledby': 'holdem-overcard-title' },
    sectionHeader(
      'holdem-overcard-title',
      'OVERCARDS',
      '口袋对子会被盖帽吗？',
      '“被盖帽”指至少一张公共牌的点数高于你的口袋对子。选一个对子看看。',
    ),
    h(
      'div',
      { className: 'holdem-overcard' },
      rankGrid,
      h(
        'div',
        { className: 'holdem-overcard__board' },
        h(
          'div',
          { className: 'holdem-overcard__hand' },
          pairCards,
          h(
            'div',
            { className: 'holdem-overcard__meta' },
            h('span', { className: 'holdem-overcard__label' }, '当前对子'),
            pairName,
            higher,
          ),
        ),
        h(
          'div',
          { className: 'holdem-meters' },
          h(
            'div',
            { className: 'holdem-meter' },
            h(
              'div',
              { className: 'holdem-meter__head' },
              h('span', {}, '翻牌圈被盖帽'),
              flopValue,
            ),
            h('span', { className: 'holdem-meter__track', 'aria-hidden': 'true' }, flopFill),
          ),
          h(
            'div',
            { className: 'holdem-meter' },
            h(
              'div',
              { className: 'holdem-meter__head' },
              h('span', {}, '到河牌被盖帽'),
              riverValue,
            ),
            h('span', { className: 'holdem-meter__track', 'aria-hidden': 'true' }, riverFill),
          ),
        ),
      ),
    ),
    announcement,
    fullTable,
    h(
      'p',
      { className: 'holdem-footnote' },
      '这里只统计更高点数是否出现，不代表对手已经成牌，也不考虑牌面结构。被盖帽概率与口袋对子的点数有关，和具体花色无关。',
    ),
  );

  updateOvercard(12, false);
  return section;
}

function createOutsSection() {
  let outs = 9;
  let street = 'flop';

  const count = h('output', {
    className: 'holdem-outs__count',
    id: 'holdem-outs-value',
    for: 'holdem-outs',
  });
  const range = h('input', {
    type: 'range',
    id: 'holdem-outs',
    className: 'holdem-range',
    min: '0',
    max: '20',
    step: '1',
    value: String(outs),
    'aria-describedby': 'holdem-outs-note',
    onInput: (event) => {
      setOuts(Number(event.currentTarget.value));
    },
  });
  const presetButtons = new Map();
  const presets = h(
    'div',
    { className: 'holdem-presets', role: 'group', 'aria-label': '常见听牌补牌数' },
    ...OUTS_PRESETS.map((preset) => {
      const button = h(
        'button',
        {
          type: 'button',
          className: 'holdem-preset',
          'aria-label': `${preset.name}，${preset.outs} 张补牌`,
          'aria-pressed': 'false',
          onClick: () => setOuts(preset.outs),
        },
        h('span', {}, preset.label),
        h('span', { className: 'holdem-preset__count' }, `${preset.outs} 张`),
      );

      presetButtons.set(preset.outs, button);
      return button;
    }),
  );

  const streets = new Map([
    ['flop', '翻牌圈'],
    ['turn', '转牌圈'],
  ]);
  const streetButtons = new Map();
  const streetSwitch = h(
    'div',
    { className: 'holdem-streets', role: 'group', 'aria-label': '当前牌圈' },
    ...Array.from(streets, ([id, label]) => {
      const button = h(
        'button',
        {
          type: 'button',
          className: 'holdem-street',
          'aria-pressed': String(id === street),
          onClick: () => setStreet(id),
        },
        label,
      );

      streetButtons.set(id, button);
      return button;
    }),
  );

  const nextLabel = h('span', { className: 'holdem-result__label' });
  const nextValue = h('strong', { className: 'holdem-result__value' });
  const nextFill = h('span', { className: 'holdem-meter__fill' });
  const riverValue = h('strong', { className: 'holdem-result__value' });
  const riverFill = h('span', { className: 'holdem-meter__fill' });
  const riverBlock = h(
    'div',
    { className: 'holdem-result' },
    h(
      'div',
      { className: 'holdem-result__head' },
      h('span', { className: 'holdem-result__label' }, '到河牌 · 还有两张'),
      riverValue,
    ),
    h('span', { className: 'holdem-meter__track', 'aria-hidden': 'true' }, riverFill),
  );

  const results = h(
    'div',
    { className: 'holdem-outs__results', 'aria-live': 'polite', 'aria-atomic': 'true' },
    h(
      'div',
      { className: 'holdem-result' },
      h(
        'div',
        { className: 'holdem-result__head' },
        nextLabel,
        nextValue,
      ),
      h('span', { className: 'holdem-meter__track', 'aria-hidden': 'true' }, nextFill),
    ),
    riverBlock,
  );

  const context = h('p', { className: 'holdem-outs__context' });

  function setOuts(nextOuts) {
    const numeric = Number.isFinite(Number(nextOuts)) ? Math.round(Number(nextOuts)) : 0;
    outs = Math.min(20, Math.max(0, numeric));

    range.value = String(outs);
    count.textContent = `${outs} 张`;

    for (const [value, button] of presetButtons) {
      button.setAttribute('aria-pressed', String(value === outs));
    }

    updateResults();
  }

  function setStreet(nextStreet) {
    if (!streets.has(nextStreet)) return;
    street = nextStreet;

    for (const [id, button] of streetButtons) {
      button.setAttribute('aria-pressed', String(id === street));
    }

    updateResults();
  }

  function updateResults() {
    const unseen = OUTS_STREETS[street].unseen;
    const next = outsChance(outs, 1, unseen);
    const byRiver = street === 'flop'
      ? outsChance(outs, OUTS_STREETS.flop.cardsToCome, OUTS_STREETS.flop.unseen)
      : 0;

    nextLabel.textContent = street === 'flop' ? '下一张 · 转牌' : '下一张 · 河牌';
    nextValue.textContent = formatPercent(next);
    nextFill.style.width = `${next * 100}%`;
    riverBlock.hidden = street !== 'flop';

    if (street === 'flop') {
      riverValue.textContent = formatPercent(byRiver);
      riverFill.style.width = `${byRiver * 100}%`;
    }

    context.textContent = street === 'flop'
      ? '翻牌圈：还剩 47 张未现牌，可以再发转牌和河牌。'
      : '转牌圈：还剩 46 张未现牌，只剩下河牌一张。';
  }

  const section = h(
    'section',
    { className: 'holdem-section', 'aria-labelledby': 'holdem-outs-title' },
    sectionHeader(
      'holdem-outs-title',
      'DRAWING OUTS',
      '还差几张补牌？',
      '按净补牌数计算下一张或到河牌补中的概率。',
    ),
    h(
      'div',
      { className: 'holdem-outs' },
      h(
        'div',
        { className: 'holdem-outs__control' },
        h(
          'label',
          { className: 'holdem-outs__label', for: 'holdem-outs' },
          h('span', {}, '补牌数'),
          count,
        ),
        range,
        h(
          'div',
          { className: 'holdem-outs__scale', 'aria-hidden': 'true' },
          h('span', {}, '0'),
          h('span', {}, '20'),
        ),
        presets,
      ),
      h(
        'div',
        { className: 'holdem-outs__control' },
        h('p', { className: 'holdem-outs__label' }, h('span', {}, '当前牌圈')),
        streetSwitch,
        context,
      ),
      results,
      h(
        'p',
        { className: 'holdem-footnote', id: 'holdem-outs-note' },
        '补牌数只算净补牌：能把你的牌变成赢牌、且不会被对手更强牌型压住的牌。4/2 法则只是近似，这里使用精确概率。',
      ),
    ),
  );

  setOuts(outs);
  return section;
}

function createDistributionSection() {
  const maxProbability = Math.max(...SEVEN_CARD_HANDS.map((hand) => hand.probability));
  const onePair = SEVEN_CARD_HANDS.find((hand) => hand.id === 'onePair');

  const rows = SEVEN_CARD_HANDS.map((hand) =>
    h(
      'div',
      { className: 'holdem-dist__row' },
      h('span', { className: 'holdem-dist__label' }, hand.label),
      h('span', { className: 'holdem-dist__value' }, formatPercent(hand.probability)),
      h(
        'span',
        { className: 'holdem-dist__track', 'aria-hidden': 'true' },
        h('span', {
          className: 'holdem-dist__fill',
          style: `width: ${(hand.probability / maxProbability) * 100}%`,
        }),
      ),
    ),
  );

  return h(
    'section',
    { className: 'holdem-section', 'aria-labelledby': 'holdem-distribution-title' },
    sectionHeader(
      'holdem-distribution-title',
      'SEVEN CARDS',
      '七张牌，最后是什么牌型？',
      '任意 7 张牌（2 张底牌 + 5 张公共牌）的最终牌型分布。',
    ),
    h(
      'details',
      { className: 'holdem-disclosure' },
      h(
        'summary',
        { className: 'holdem-disclosure__summary' },
        h(
          'span',
          { className: 'holdem-disclosure__title' },
          '展开九种最终牌型',
        ),
        h(
          'span',
          { className: 'holdem-disclosure__aside' },
          `一对最多 ${formatPercent(onePair.probability)}`,
        ),
      ),
      h(
        'div',
        { className: 'holdem-disclosure__body' },
        h('div', { className: 'holdem-dist' }, ...rows),
        h(
          'p',
          { className: 'holdem-footnote' },
          '这是任意七张牌的无条件分布，不是针对某一手底牌的胜率；同花顺包含皇家同花顺。',
        ),
      ),
    ),
  );
}

function createMethodsSection() {
  return h(
    'section',
    { className: 'holdem-section', 'aria-labelledby': 'holdem-methods-title' },
    sectionHeader(
      'holdem-methods-title',
      'METHOD',
      '口径与来源',
      '每个数字都要说清楚它到底在算什么。',
    ),
    h(
      'details',
      { className: 'holdem-disclosure' },
      h(
        'summary',
        { className: 'holdem-disclosure__summary' },
        h('span', { className: 'holdem-disclosure__title' }, '展开计算口径与参考资料'),
      ),
      h(
        'div',
        { className: 'holdem-disclosure__body' },
        h(
          'ul',
          { className: 'holdem-method-list' },
          ...METHOD_NOTES.map((note) => h('li', {}, note)),
        ),
        h(
          'div',
          { className: 'holdem-sources' },
          h('p', { className: 'holdem-sources__title' }, '资料核对'),
          ...SOURCES.map((source) =>
            h(
              'div',
              { className: 'holdem-source' },
              h(
                'a',
                {
                  className: 'holdem-source__link',
                  href: source.url,
                  target: '_blank',
                  rel: 'noopener noreferrer',
                },
                source.title,
              ),
              h('span', { className: 'holdem-source__publisher' }, ` · ${source.publisher}`),
              h('p', { className: 'holdem-source__note' }, source.note),
            ),
          ),
          h(
            'p',
            { className: 'holdem-sources__date' },
            `资料核对日期：${SOURCE_CHECKED_AT}。`,
          ),
        ),
      ),
    ),
  );
}

/**
 * @returns {{ element: HTMLElement, heading: HTMLElement }}
 */
export function createTexasHoldemView() {
  const duel = createDuelSection();
  const heading = h(
    'h1',
    { id: 'game-title', className: 'game-title route-title', tabindex: '-1' },
    '德州扑克助手',
  );

  const element = h(
    'main',
    { className: 'page game-page holdem-page', 'aria-labelledby': 'game-title' },
    h(
      'nav',
      { className: 'game-topbar', 'aria-label': '游戏导航' },
      h(
        'a',
        { className: 'back-link', href: '#/' },
        h('span', { className: 'back-link__arrow', 'aria-hidden': 'true' }, '←'),
        h('span', {}, '游戏库'),
      ),
    ),
    h(
      'header',
      { className: 'game-heading holdem-heading' },
      h('p', { className: 'eyebrow' }, "TOOL · HOLD'EM"),
      heading,
      h('p', { className: 'game-tagline' }, PAGE_COPY.tagline),
      h(
        'p',
        { className: 'holdem-starting' },
        '起手牌基础：口袋对子 ',
        h('strong', {}, STARTING_HAND_COPY.pocketPair),
        ' · 同花底牌 ',
        h('strong', {}, STARTING_HAND_COPY.suited),
      ),
      h('p', { className: 'holdem-scope' }, PAGE_COPY.scope),
    ),
    createRulesLink(),
    createOpenRangesLink(),
    duel.element,
    createQuickStats(),
    createFlopSection(),
    createRiverSection(),
    createOvercardSection(),
    createOutsSection(),
    createDistributionSection(),
    createMethodsSection(),
    h('p', { className: 'holdem-disclaimer' }, PAGE_COPY.disclaimer),
  );

  return {
    element,
    heading,
    destroy() {
      duel.destroy();
    },
  };
}
