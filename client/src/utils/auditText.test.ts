import {
  AUDIT_EVENT_LABELS,
  describeAuditEvent,
} from '@shared/types/audit.text';
import { AUDIT_EVENT_TYPES } from '@shared/types/audit.types';

const SYD = 'Australia/Sydney';

describe('audit event wording', () => {
  it('has a label and a sentence for every event type', () => {
    for (const type of AUDIT_EVENT_TYPES) {
      expect(AUDIT_EVENT_LABELS[type]).toBeTruthy();
      expect(
        describeAuditEvent(
          { type, detail: {}, subjectLabel: 'Sara Kaur' },
          SYD,
        ),
      ).toEqual(expect.any(String));
    }
  });

  it('writes a new shift on the venue’s clock, across a daylight saving change', () => {
    // 19:00Z on 4 October is 06:00 on the 5th in Sydney (UTC+11).
    expect(
      describeAuditEvent(
        {
          type: 'shift.created',
          subjectLabel: null,
          detail: {
            roleTag: 'team_leader',
            start: '2026-10-04T19:00:00.000Z',
            end: '2026-10-05T03:00:00.000Z',
          },
        },
        SYD,
      ),
    ).toBe('New team leader shift, Mon 5 Oct 06:00 to 14:00');
  });

  it('says who had a shift and who has it now', () => {
    expect(
      describeAuditEvent(
        {
          type: 'shift.assigned',
          subjectLabel: 'Sara Kaur',
          detail: { fromLabel: null, toLabel: 'Sara Kaur' },
        },
        SYD,
      ),
    ).toBe('Sara Kaur now has the shift (was open)');
  });

  it('lists each changed field of an edit', () => {
    const text = describeAuditEvent(
      {
        type: 'shift.updated',
        subjectLabel: null,
        detail: {
          changes: [
            {
              field: 'end',
              from: '2026-10-05T03:00:00.000Z',
              to: '2026-10-05T04:00:00.000Z',
            },
            { field: 'roleTag', from: 'employee', to: 'team_leader' },
          ],
        },
      },
      SYD,
    );
    expect(text).toBe(
      'end from Mon 5 Oct 14:00 to Mon 5 Oct 15:00; roleTag from team member to team leader',
    );
  });

  it('gives a rejected trade its reason', () => {
    expect(
      describeAuditEvent(
        {
          type: 'trade.rejected',
          subjectLabel: null,
          detail: { reason: 'Short staffed' },
        },
        SYD,
      ),
    ).toBe('Rejected: Short staffed');
  });
});
