import type { BadgeTone } from '../../components/ui';
import type { PolicyState } from '@shared/types/hr.types';

/** How each policy state reads on a badge, everywhere policies are listed. */
export const policyStateLabel = (state: PolicyState): string =>
  ({
    draft: 'Draft',
    current: 'In force',
    superseded: 'Replaced',
    withdrawn: 'Withdrawn',
  })[state];

export const policyStateTone = (state: PolicyState): BadgeTone =>
  (
    ({
      draft: 'neutral',
      current: 'success',
      superseded: 'outline',
      withdrawn: 'warning',
    }) as const
  )[state];

/** "3 Sept 2026" for a timestamp, in the viewer's locale. */
export const policyDate = (iso: string | null): string =>
  iso
    ? new Date(iso).toLocaleDateString('en-AU', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '';
