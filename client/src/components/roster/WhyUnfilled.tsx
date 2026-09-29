import { useId, useState } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { colors } from '../../theme/colors';
import Avatar from '../ui/Avatar';
import Icon from '../ui/Icon';
import type { UnassignedShift } from '@shared/types/scheduler.types';
import {
  clockOf,
  dayOf,
  dependsOnRoster,
  describeReason,
  roleName,
  summariseShift,
} from '../../utils/whyUnfilled';

export interface WhyUnfilledProps {
  shift: UnassignedShift;
  /** Name for an employee id when the blocker does not carry one. */
  nameOf?: (employeeId: string) => string;
  /** Start expanded (the first gap on a page, say). */
  defaultOpen?: boolean;
  /**
   * 'solve' right after a run, where "roster" reasons came from this run;
   * 'roster' on a saved roster, where every other shift is already fixed.
   */
  context?: 'solve' | 'roster';
}

/**
 * "Why couldn't this shift be filled?" for one open shift: every person the
 * scheduler considered, and the rule or rules that ruled each one out.
 *
 * A disclosure rather than a table so it reads as sentences on a phone and
 * works from the keyboard: the header is a button with aria-expanded.
 */
export default function WhyUnfilled({
  shift,
  nameOf,
  defaultOpen = false,
  context = 'solve',
}: WhyUnfilledProps) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  const blockers = shift.blockers ?? [];
  const unexplained = shift.unexplained ?? [];
  const label = (id: string, fallback?: string) =>
    fallback ?? nameOf?.(id) ?? 'A staff member';

  return (
    <Box
      sx={{
        border: `1px solid ${colors.border}`,
        borderRadius: colors.radii.md,
        backgroundColor: colors.surface,
        overflow: 'hidden',
      }}
    >
      <ButtonBase
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        sx={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          px: 1.75,
          py: 1.25,
          textAlign: 'left',
          justifyContent: 'flex-start',
          '&:hover': { backgroundColor: colors.surface2 },
          '&.Mui-focusVisible': {
            outline: `2px solid ${colors.primary}`,
            outlineOffset: '-2px',
          },
        }}
      >
        <Box
          sx={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            flex: 'none',
            backgroundColor: colors.warning,
          }}
        />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            sx={{ fontSize: 13.5, fontWeight: 600, color: colors.heading }}
          >
            {dayOf(shift.start)} · {clockOf(shift.start)}–{clockOf(shift.end)}{' '}
            <Box
              component="span"
              sx={{ fontWeight: 400, color: colors.secondary }}
            >
              · {roleName(shift.role_tag)}
            </Box>
          </Typography>
          <Typography sx={{ fontSize: 12.5, color: colors.secondary }}>
            {context === 'roster' && unexplained.length > 0
              ? summariseShift(shift, context)
              : `Why it is open: ${summariseShift(shift, context)}`}
          </Typography>
        </Box>
        <Box
          sx={{
            color: colors.secondary,
            transform: open ? 'rotate(90deg)' : 'none',
            transition: `transform ${colors.motion}`,
            display: 'flex',
          }}
        >
          <Icon name="chevron-right" size={16} />
        </Box>
      </ButtonBase>

      {open && (
        <Box
          id={panelId}
          sx={{ borderTop: `1px solid ${colors.border}`, px: 1.75, py: 1.25 }}
        >
          {blockers.length === 0 && unexplained.length === 0 && (
            <Typography sx={{ fontSize: 13, color: colors.secondary }}>
              There is nobody on staff who could be considered for this shift.
              Add staff or their availability first.
            </Typography>
          )}
          <Box
            component="ul"
            sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1.25 }}
          >
            {blockers.map((b) => {
              const name = label(b.employee_id, b.employee_name);
              return (
                <Box
                  component="li"
                  key={b.employee_id}
                  sx={{ display: 'flex', gap: 1.25, alignItems: 'flex-start' }}
                >
                  <Avatar name={name} size={24} />
                  <Box sx={{ minWidth: 0 }}>
                    {b.reasons.map((r, i) => (
                      <Typography
                        key={`${r.code}-${i}`}
                        sx={{
                          fontSize: 13,
                          color: colors.text,
                          lineHeight: 1.5,
                        }}
                      >
                        <Box
                          component="span"
                          sx={{ fontWeight: 600, color: colors.heading }}
                        >
                          {name}
                        </Box>{' '}
                        {describeReason(r, shift)}
                        {r.source === 'roster' && (
                          <Box
                            component="span"
                            sx={{
                              ml: 0.75,
                              fontSize: 11,
                              fontWeight: 600,
                              color: colors.infoText,
                              backgroundColor: colors.infoSoft,
                              borderRadius: colors.radii.sm,
                              px: 0.75,
                              py: '1px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {context === 'solve'
                              ? 'from this run'
                              : 'from this roster'}
                          </Box>
                        )}
                      </Typography>
                    ))}
                  </Box>
                </Box>
              );
            })}
            {unexplained.map((id) => (
              <Box
                component="li"
                key={id}
                sx={{ display: 'flex', gap: 1.25, alignItems: 'flex-start' }}
              >
                <Avatar name={label(id)} size={24} />
                <Typography sx={{ fontSize: 13, color: colors.text }}>
                  <Box
                    component="span"
                    sx={{ fontWeight: 600, color: colors.heading }}
                  >
                    {label(id)}
                  </Box>{' '}
                  {context === 'solve'
                    ? 'breaks none of your rules for this shift. The scheduler ran out of time before it got to them; run it again.'
                    : 'could take this shift without breaking any of your rules.'}
                </Typography>
              </Box>
            ))}
          </Box>
          {dependsOnRoster(shift) && (
            <Typography
              sx={{ fontSize: 12, color: colors.secondary, mt: 1.25 }}
            >
              Reasons marked{' '}
              {context === 'solve' ? '"from this run"' : '"from this roster"'}{' '}
              come from another shift the person already has. Moving that shift
              to someone else could free them up for this one.
            </Typography>
          )}
        </Box>
      )}
    </Box>
  );
}
