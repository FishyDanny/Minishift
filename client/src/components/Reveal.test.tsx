import { render, screen } from '@testing-library/react';
import type { Mock } from 'vitest';
import Reveal from './Reveal';

/**
 * The property worth protecting is that content is never stranded invisible.
 * A reveal that fails closed is worse than no reveal at all, so both of the
 * "cannot animate" paths must render at full opacity.
 */

interface ObserverInstance {
  callback: IntersectionObserverCallback;
  observe: Mock;
  disconnect: Mock;
}

const ORIGINAL_IO = (
  globalThis as { IntersectionObserver?: typeof IntersectionObserver }
).IntersectionObserver;

/**
 * Reveal renders a single Box around its children, so when the child is a
 * bare string the element holding that text IS the wrapper.
 */
function opacityOf(el: HTMLElement): string {
  return getComputedStyle(el).opacity;
}

afterEach(() => {
  (
    globalThis as { IntersectionObserver?: typeof IntersectionObserver }
  ).IntersectionObserver = ORIGINAL_IO;
});

describe('Reveal', () => {
  describe('when it cannot animate', () => {
    it('renders visible with no IntersectionObserver', () => {
      // jsdom provides none, which is also the oldest-browser case.
      expect(ORIGINAL_IO).toBeUndefined();

      render(<Reveal>visible content</Reveal>);
      const text = screen.getByText('visible content');
      expect(opacityOf(text)).toBe('1');
    });

    it('renders visible when the user prefers reduced motion', () => {
      const instances: ObserverInstance[] = [];
      (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver =
        class {
          constructor(cb: IntersectionObserverCallback) {
            instances.push({
              callback: cb,
              observe: vi.fn(),
              disconnect: vi.fn(),
            });
          }
          observe() {}
          disconnect() {}
        };

      window.matchMedia = ((query: string) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      })) as unknown as typeof window.matchMedia;

      render(<Reveal>reduced motion content</Reveal>);
      const text = screen.getByText('reduced motion content');
      expect(opacityOf(text)).toBe('1');
      // It must not even bother observing.
      expect(instances).toHaveLength(0);
    });
  });

  it('always renders its children into the DOM, hidden or not', () => {
    // Opacity is the only thing that changes -- the content is present for
    // screen readers and for search engines either way.
    render(<Reveal>indexable content</Reveal>);
    expect(screen.getByText('indexable content')).toBeInTheDocument();
  });
});
