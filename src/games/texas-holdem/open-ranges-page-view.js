import { h } from '../../lib/dom.js';
import { createOpenRangesContent } from './open-ranges-view.js';

/**
 * @returns {{ element: HTMLElement, heading: HTMLElement }}
 */
export function createOpenRangesPageView() {
  const content = createOpenRangesContent();

  return {
    element: h(
      'main',
      {
        className: 'page open-ranges-page',
        'aria-labelledby': 'open-ranges-title',
      },
      h(
        'nav',
        { className: 'game-topbar open-ranges-page__topbar', 'aria-label': 'Open 范围页导航' },
        h(
          'a',
          { className: 'back-link', href: '#/game/texas-holdem' },
          h('span', { className: 'back-link__arrow', 'aria-hidden': 'true' }, '←'),
          h('span', {}, '返回助手'),
        ),
      ),
      content.element,
    ),
    heading: content.heading,
  };
}
