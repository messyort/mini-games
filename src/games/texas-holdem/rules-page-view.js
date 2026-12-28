import { h } from '../../lib/dom.js';
import { createRulesContent } from './rules-view.js';

const ASSISTANT_ROUTE = '#/game/texas-holdem';
const DOUBLE_TAP_MS = 320;

/**
 * Dedicated rules page. A back link sits in the top-left corner; double
 * clicking/tapping anywhere outside a control also returns to the assistant.
 *
 * @returns {{ element: HTMLElement, heading: HTMLElement }}
 */
export function createRulesPageView() {
  const content = createRulesContent();
  const heading = content.querySelector('#rules-page-title');
  let lastClickAt = 0;

  const element = h(
    'main',
    { className: 'page rules-page', 'aria-labelledby': 'rules-page-title' },
    h(
      'nav',
      { className: 'game-topbar rules-page__topbar', 'aria-label': '规则页导航' },
      h(
        'a',
        { className: 'back-link', href: ASSISTANT_ROUTE },
        h('span', { className: 'back-link__arrow', 'aria-hidden': 'true' }, '←'),
        h('span', {}, '返回助手'),
      ),
      h('span', { className: 'rules-page__hint' }, '双击返回'),
    ),
    content,
  );

  element.addEventListener('click', (event) => {
    const interactive = event.target?.closest?.(
      'a, button, input, select, textarea, summary',
    );

    if (interactive) {
      lastClickAt = 0;
      return;
    }

    const now = performance.now();

    if (now - lastClickAt <= DOUBLE_TAP_MS) {
      lastClickAt = 0;
      window.location.hash = ASSISTANT_ROUTE;
      return;
    }

    lastClickAt = now;
  });

  return { element, heading };
}
