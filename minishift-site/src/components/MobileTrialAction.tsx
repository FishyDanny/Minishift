import { useEffect, useRef, useState } from 'react';
import Button from './Button';
import { primaryAction } from '../config';

/**
 * The fixed action bar on small screens. It carries the header's action, so it
 * only appears while no other copy of that action, and not the roster check,
 * is on screen: it never sits under an identical button or over the proof.
 */
export default function MobileTrialAction() {
  const action = primaryAction();
  const barRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return undefined;
    }

    const bar = barRef.current;
    const targets = [
      ...document.querySelectorAll<HTMLElement>('a[href], .rc'),
    ].filter(
      (element) =>
        !bar?.contains(element) &&
        (element.classList.contains('rc') ||
          element.getAttribute('href') === action.href),
    );
    const inView = new Set<Element>();

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) inView.add(entry.target);
        else inView.delete(entry.target);
      }
      setShown(inView.size === 0);
    });
    for (const target of targets) observer.observe(target);

    return () => observer.disconnect();
  }, [action.href]);

  return (
    <div
      ref={barRef}
      className={`fixed inset-x-0 bottom-0 z-50 border-t border-line-strong bg-panel p-3 transition-[translate,visibility] duration-200 ease-out md:hidden ${shown ? 'visible translate-y-0' : 'invisible translate-y-full'}`}
    >
      <Button href={action.href} className="w-full" label={action.ariaLabel}>
        {action.label}
      </Button>
    </div>
  );
}
