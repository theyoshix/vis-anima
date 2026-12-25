import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { eventHandlers, VisAnima } from './vis-anima.js';

describe('VisAnima', () => {
  it('renders a <vis-anima> element with src, class and style', () => {
    const html = renderToString(
      createElement(VisAnima, { src: '/a.anima', className: 'avatar', style: { height: 300 } }),
    );
    expect(html).toContain('<vis-anima');
    expect(html).toContain('src="/a.anima"');
    expect(html).toContain('class="avatar"');
    expect(html).toContain('height:300px');
  });

  it('maps callbacks to events', () => {
    const seen: unknown[] = [];
    const handlers = eventHandlers({
      onLoad: () => seen.push('load'),
      onError: (e) => seen.push(e),
    });
    expect(handlers.map(([name]) => name)).toEqual(['load', 'error']);
    handlers[1]?.[1](new CustomEvent('error', { detail: 'oops' }));
    expect(seen).toEqual(['oops']);
  });
});
