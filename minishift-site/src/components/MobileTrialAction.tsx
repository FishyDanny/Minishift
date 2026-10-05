import { useEffect, useState } from 'react';
import Button from './Button';
import { primaryAction } from '../config';

/**
 * The fixed action bar for small screens. While another copy of the same
 * action (marked data-action-anchor) is on screen the bar steps aside, so the
 * same button is never shown twice at once.
 */
export default function MobileTrialAction() {
  const action = primaryAction();
  const [anchorsVisible, setAnchorsVisible] = useState(0);

  useEffect(() => {
    const anchors = document.querySelectorAll('[data-action-anchor]');
    if (anchors.length === 0 || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      setAnchorsVisible(visible.size);
    });
    anchors.forEach((anchor) => observer.observe(anchor));
    return () => observer.disconnect();
  }, []);

  return (
    <div
      hidden={anchorsVisible > 0}
      className="fixed inset-x-0 bottom-0 z-50 border-t-2 border-ink bg-canary p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <Button href={action.href} className="w-full" label={action.ariaLabel}>
        {action.label}
      </Button>
    </div>
  );
}
