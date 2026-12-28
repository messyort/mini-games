import { h } from '../../lib/dom.js';
import {
  BETTING_ACTIONS,
  HAND_RANKINGS,
  RULES_STEPS,
  RULES_TIPS,
} from './rules.js';

function blockHead(kicker, title, id, copy) {
  return h(
    'header',
    { className: 'holdem-rules__block-head' },
    h('p', { className: 'holdem-rules__kicker' }, kicker),
    h('h2', { className: 'holdem-rules__block-title', id }, title),
    copy ? h('p', { className: 'holdem-rules__block-copy' }, copy) : null,
  );
}

function rulesBanner({
  titleTag = 'h2',
  titleId,
  titleClass = '',
  titleTabIndex,
  lede,
  showCue = false,
}) {
  return h(
    'div',
    { className: 'holdem-rules__banner' },
    h('span', { className: 'holdem-rules__watermark', 'aria-hidden': 'true' }, '♠'),
    h('p', { className: 'eyebrow' }, 'HOW TO PLAY'),
    h(
      titleTag,
      {
        className: `holdem-rules__title${titleClass ? ` ${titleClass}` : ''}`,
        id: titleId,
        tabindex: titleTabIndex,
      },
      '德州扑克',
      h('span', {}, '规则'),
    ),
    h('p', { className: 'holdem-rules__lede' }, lede),
    showCue
      ? h(
          'span',
          { className: 'holdem-rules__cue' },
          '查看完整规则',
          h('span', { className: 'holdem-rules__cue-arrow', 'aria-hidden': 'true' }, '→'),
        )
      : null,
  );
}

function createRulesBody() {
  return h(
    'div',
    { className: 'holdem-rules__body' },
    h(
      'section',
      {
        className: 'holdem-rules__block',
        'aria-labelledby': 'holdem-rules-flow-title',
      },
      blockHead(
        'THE HAND',
        '一局怎么走',
        'holdem-rules-flow-title',
        '一张牌桌，一轮一轮把公共牌发完。',
      ),
      h(
        'ol',
        { className: 'holdem-rules__flow' },
        ...RULES_STEPS.map((step) =>
          h(
            'li',
            { className: 'holdem-rules__step' },
            h(
              'span',
              { className: 'holdem-rules__step-number', 'aria-hidden': 'true' },
              step.step,
            ),
            h(
              'div',
              { className: 'holdem-rules__step-body' },
              h('h3', {}, step.title),
              h('p', {}, step.copy),
            ),
          ),
        ),
      ),
    ),
    h(
      'section',
      {
        className: 'holdem-rules__block',
        'aria-labelledby': 'holdem-rules-rankings-title',
      },
      blockHead(
        'HAND RANKINGS',
        '牌型大小',
        'holdem-rules-rankings-title',
        '从大到小排列；牌型类别优先，同类再比点数。',
      ),
      h(
        'ol',
        { className: 'holdem-rules__rankings' },
        ...HAND_RANKINGS.map((ranking, index) =>
          h(
            'li',
            { className: 'holdem-rules__ranking' },
            h(
              'span',
              { className: 'holdem-rules__ranking-number', 'aria-hidden': 'true' },
              String(index + 1).padStart(2, '0'),
            ),
            h(
              'div',
              { className: 'holdem-rules__ranking-body' },
              h('h3', {}, ranking.name),
              h('p', { className: 'holdem-rules__pattern' }, ranking.pattern),
              h('p', { className: 'holdem-rules__example' }, ranking.example),
              ranking.note
                ? h('p', { className: 'holdem-rules__note' }, ranking.note)
                : null,
            ),
          ),
        ),
      ),
    ),
    h(
      'section',
      {
        className: 'holdem-rules__block',
        'aria-labelledby': 'holdem-rules-actions-title',
      },
      blockHead(
        'BETTING',
        '下注动作',
        'holdem-rules-actions-title',
        '每一轮下注，都要在这些动作里选一个。',
      ),
      h(
        'dl',
        { className: 'holdem-rules__actions' },
        ...BETTING_ACTIONS.map((action) =>
          h(
            'div',
            { className: 'holdem-rules__action' },
            h('dt', {}, action.name),
            h('dd', {}, action.copy),
          ),
        ),
      ),
    ),
    h(
      'div',
      { className: 'holdem-rules__tips' },
      h('p', { className: 'holdem-rules__tips-title' }, '容易搞混的地方'),
      h(
        'ul',
        {},
        ...RULES_TIPS.map((tip) => h('li', {}, tip)),
      ),
    ),
  );
}

/**
 * Entry card shown on the assistant page.
 *
 * @returns {HTMLAnchorElement}
 */
export function createRulesLink() {
  return h(
    'a',
    {
      className: 'holdem-rules-link',
      href: '#/game/texas-holdem/rules',
      'aria-labelledby': 'holdem-rules-link-title',
    },
    rulesBanner({
      titleId: 'holdem-rules-link-title',
      lede: '从发牌到下注，从牌型到摊牌，一页看懂。',
      showCue: true,
    }),
  );
}

/**
 * Full rule book used by the dedicated rules page.
 *
 * @returns {HTMLElement}
 */
export function createRulesContent() {
  return h(
    'div',
    { className: 'holdem-rules' },
    rulesBanner({
      titleTag: 'h1',
      titleId: 'rules-page-title',
      titleClass: 'route-title',
      titleTabIndex: '-1',
      lede: '两张底牌，五张公共牌。按常规无限注规则，先看懂怎么走，再算胜率。',
    }),
    createRulesBody(),
  );
}
