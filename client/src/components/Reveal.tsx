import { useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import type { SxProps, Theme } from '@mui/material/styles';

/**
 * Fades and lifts its children into place the first time they scroll into
 * view. Used on the landing page to give the page some life without pulling in
 * an animation library -- framer-motion would add roughly 35kB gzipped to a
 * bundle already near 280kB, for an effect that is two CSS properties.
 *
 * The failure mode this is written around is a permanently invisible page. An
 * element that starts at opacity 0 and waits for JavaScript is content that
 * disappears if anything goes wrong, so visibility defaults to ON and is only
 * turned off when the browser can actually animate it back:
 *
 *   - no IntersectionObserver -> render visible, never observe
 *   - prefers-reduced-motion   -> render visible, never observe
 *
 * There is a CSS media guard as well as the JavaScript check. The JavaScript
 * decides whether to animate at all; the media query is the backstop that
 * forces the finished state even if the component somehow mounted hidden.
 */

/**
 * Read the user's motion preference. Guards `matchMedia` because jsdom does
 * not implement it, and this runs during render.
 */
function prefersReducedMotion(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function canAnimate(): boolean {
  if (typeof IntersectionObserver === 'undefined') return false;
  return !prefersReducedMotion();
}

export interface RevealProps {
  children: React.ReactNode;
  /** Stagger in milliseconds, for revealing siblings in sequence. */
  delay?: number;
  /** How far it travels, in pixels. Keep it small; this is a nudge, not a slide. */
  distance?: number;
  sx?: SxProps<Theme>;
}

export default function Reveal({
  children,
  delay = 0,
  distance = 16,
  sx,
}: RevealProps) {
  // Visible unless we know we can animate. Never the other way round.
  const [shown, setShown] = useState<boolean>(() => !canAnimate());
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (shown) return;
    const node = ref.current;
    if (!node) return;

    let observer: IntersectionObserver | null = null;
    let secondFrame = 0;

    // Observation is deferred by two animation frames, and that delay is the
    // whole reason this works.
    //
    // Observing during mount delivers a first callback computed against a
    // document that has not finished laying out. Emotion injects the MUI
    // styles as the tree renders, so for that first moment the page is a
    // fraction of its eventual height and every section -- pricing, FAQ, the
    // footer, all 3000px of it -- sits inside the viewport and reports as
    // intersecting. The entire page then reveals itself at once on load, which
    // looks like the effect working and is in fact the effect not running at
    // all. Two frames puts this after the first real paint, when the rects are
    // the ones the user will actually scroll through.
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => {
        observer = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) {
                setShown(true);
                // One-shot: re-animating on every scroll past is a distraction.
                observer?.disconnect();
                return;
              }
            }
          },
          // A negative bottom margin holds the reveal until the element is
          // properly on screen rather than clipping the viewport edge.
          { threshold: 0.1, rootMargin: '0px 0px -40px 0px' },
        );
        observer.observe(node);
      });
    });

    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
      observer?.disconnect();
    };
  }, [shown]);

  return (
    <Box
      ref={ref}
      sx={{
        opacity: shown ? 1 : 0,
        transform: shown ? 'none' : `translate3d(0, ${distance}px, 0)`,
        transition:
          'opacity 640ms cubic-bezier(0.22, 0.61, 0.36, 1), transform 640ms cubic-bezier(0.22, 0.61, 0.36, 1)',
        transitionDelay: `${delay}ms`,
        // Dropped once the element has arrived so the compositor is not left
        // holding a layer for the rest of the session.
        willChange: shown ? 'auto' : 'opacity, transform',
        '@media (prefers-reduced-motion: reduce)': {
          opacity: 1,
          transform: 'none',
          transition: 'none',
        },
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}
