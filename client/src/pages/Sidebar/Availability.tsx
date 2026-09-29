import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  Box,
  Button,
  IconButton,
  MenuItem,
  Select,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';

import {
  Badge,
  Callout,
  EmptyState,
  ErrorAlert,
  Field,
  Icon,
  LoadingState,
  Modal,
  PageHead,
  SectionCard,
  Toggle,
} from '../../components/ui';
import { colors } from '../../theme/colors';
import {
  AvailabilityEntry,
  DayOptions,
  DefaultWorkTimes,
  RepeatOptions,
} from '@shared/types/availability.types';
import {
  createAvailability,
  deleteAvailability,
  getAvailabilities,
  updateAvailability,
  type NewAvailability,
} from '../../api/availability.api';
import { getUser } from '../../utils/sessionUtils';
import {
  checkPast,
  combineDateAndTime,
  endOfDay,
  formatDate,
  formatDateForInput,
  getDate,
  getDatesBetween,
  getMonthRangeWithPadding,
  getTime,
  isToday as isDateToday,
  parseDateFromInput,
  shiftDateForRepeat,
  startOfDay,
} from '../../utils/dateUtils';
import {
  getInitialAvailabilityState,
  handleFullDayToggle,
  handleMultiDayToggle,
} from '../../utils/availabilityUtils';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

type AvailMap = Record<string, AvailabilityEntry[]>;

// Pill colours for the calendar grid: recurring series use the indigo accent,
// one-off blocks use the green semantic, and anything that has already passed
// is rendered muted so the eye is drawn to upcoming availability.
const pillStyleFor = (avail: AvailabilityEntry, isPast: boolean) => {
  const recurring = avail.repeat !== RepeatOptions.None;
  if (isPast) {
    return {
      bgcolor: colors.surface2,
      color: colors.secondary,
      border: `1px solid ${colors.borderStrong}`,
    };
  }
  if (recurring) {
    return {
      bgcolor: colors.primary,
      color: colors.surface,
      border: `1px solid ${colors.primary}`,
    };
  }
  // successText (#15803d) rather than success: white on #16a34a is 3.3:1.
  return {
    bgcolor: colors.successText,
    color: colors.surface,
    border: `1px solid ${colors.successText}`,
  };
};

const Availability = () => {
  const user = getUser();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [availabilities, setAvailabilities] = useState<AvailabilityEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalDate, setModalDate] = useState<Date | null>(null);
  const [editing, setEditing] = useState<AvailabilityEntry | null>(null);
  // Entry queued for the delete-with-recurrence confirmation. Null when the
  // confirmation is closed.
  const [deleteTarget, setDeleteTarget] = useState<AvailabilityEntry | null>(
    null,
  );

  const fetchAvailabilities = useCallback(
    async (refDate: Date) => {
      if (!user) return;
      setLoading(true);
      setError(null);
      try {
        const month = refDate.getMonth() + 1;
        const year = refDate.getFullYear();
        const data = (await getAvailabilities(month, year)) as AvailMap;
        setAvailabilities(data[user.id] ?? []);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to load availabilities';
        setError(message);
        setAvailabilities([]);
      } finally {
        setLoading(false);
      }
    },
    [user],
  );

  useEffect(() => {
    void fetchAvailabilities(currentDate);
  }, [currentDate, fetchAvailabilities]);

  const navigateMonth = (direction: 'prev' | 'next') => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth() + (direction === 'prev' ? -1 : 1);
    setCurrentDate(new Date(year, month, 1));
  };

  const goToThisMonth = () => setCurrentDate(new Date());

  const openAddForDate = (date: Date | null) => {
    setEditing(null);
    setModalDate(date);
    setModalOpen(true);
  };

  const openAddBlank = () => openAddForDate(null);

  const openEdit = (availability: AvailabilityEntry) => {
    // Edit the parent of a series rather than a single child occurrence.
    const parent = availability.parent_id
      ? availabilities.find((a) => a.id === availability.parent_id)
      : null;
    const target = parent ?? availability;
    setEditing({ ...target });
    setModalDate(new Date(getDate(target.start)));
    setModalOpen(true);
  };

  const handleSaved = () => {
    setModalOpen(false);
    setEditing(null);
    setModalDate(null);
    void fetchAvailabilities(currentDate);
  };

  const handleDelete = async (id: string, deleteAll: boolean) => {
    try {
      await deleteAvailability(id, deleteAll);
      setDeleteTarget(null);
      void fetchAvailabilities(currentDate);
      // If the deleted entry was being edited, close the modal.
      if (editing?.id === id) {
        setModalOpen(false);
        setEditing(null);
        setModalDate(null);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to delete availability';
      setError(message);
    }
  };

  // ---- Derived data -------------------------------------------------------

  const monthDays = useMemo(() => {
    const [start, end] = getMonthRangeWithPadding(currentDate);
    return getDatesBetween(start, end);
  }, [currentDate]);

  const cellAvails = useCallback(
    (cellDate: Date): AvailabilityEntry[] => {
      const cellStr = formatDateForInput(cellDate);
      return availabilities.filter(
        (a) => getDate(a.start) <= cellStr && getDate(a.end) >= cellStr,
      );
    },
    [availabilities],
  );

  const upcoming = useMemo(() => {
    const now = new Date();
    return availabilities
      .filter((a) => endOfDay(new Date(getDate(a.end))) >= now)
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
      .slice(0, 8);
  }, [availabilities]);

  const now = new Date();
  const monthLabel = `${MONTH_NAMES[currentDate.getMonth()]} ${currentDate.getFullYear()}`;

  // ---- Render -------------------------------------------------------------

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <PageHead
        title="Availability"
        subtitle="Set when you can work, manage time-off, and review the team's weekly availability."
        actions={
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              flexWrap: 'wrap',
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                border: `1px solid ${colors.border}`,
                borderRadius: colors.radii.r,
                px: 0.5,
                height: 34,
                bgcolor: colors.surface,
              }}
            >
              <IconButton
                size="small"
                onClick={() => navigateMonth('prev')}
                sx={{ color: colors.secondary }}
                aria-label="Previous month"
              >
                <Icon name="chevron-left" size={18} />
              </IconButton>
              <Typography
                sx={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: colors.heading,
                  minWidth: 130,
                  textAlign: 'center',
                  fontFamily: colors.fontMono,
                }}
              >
                {monthLabel}
              </Typography>
              <IconButton
                size="small"
                onClick={() => navigateMonth('next')}
                sx={{ color: colors.secondary }}
                aria-label="Next month"
              >
                <Icon name="chevron-right" size={18} />
              </IconButton>
            </Box>
            <Button onClick={goToThisMonth} sx={ghostButtonSx}>
              This month
            </Button>
            <Button onClick={openAddBlank} sx={primaryButtonSx}>
              <Icon name="plus" size={16} sx={{ mr: 0.5 }} />
              Add availability
            </Button>
          </Box>
        }
      />

      {error && (
        <ErrorAlert
          message={error}
          onRetry={() => void fetchAvailabilities(currentDate)}
        />
      )}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '2fr 1fr' },
          gap: 2,
          alignItems: 'start',
        }}
      >
        {/* Month calendar grid */}
        <SectionCard
          title="My availability"
          actions={
            <Badge tone="primary">
              {user
                ? `${user.first_name} ${user.last_name?.charAt(0)}`.trim()
                : 'Me'}
            </Badge>
          }
          pad={0}
        >
          {loading ? (
            <LoadingState label="Loading availability…" />
          ) : (
            <Box>
              {/* Weekday header row */}
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 1fr)',
                  borderBottom: `1px solid ${colors.border}`,
                }}
              >
                {WEEKDAY_LABELS.map((label) => (
                  <Box
                    key={label}
                    sx={{
                      padding: '8px 10px',
                      fontSize: 11,
                      fontWeight: 600,
                      color: colors.secondary,
                      textTransform: 'uppercase',
                      letterSpacing: 0.4,
                      textAlign: 'left',
                    }}
                  >
                    {label}
                  </Box>
                ))}
              </Box>

              {/* Day cells */}
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 1fr)',
                }}
              >
                {monthDays.map((day) => {
                  const inMonth = day.getMonth() === currentDate.getMonth();
                  const today = isDateToday(day, now);
                  const past = endOfDay(day) < now;
                  const dayStr = formatDateForInput(day);
                  const avails = cellAvails(day);
                  const clickable = !past && inMonth;

                  return (
                    <Box
                      key={dayStr}
                      onClick={() => clickable && openAddForDate(day)}
                      sx={{
                        minHeight: 92,
                        padding: '6px 8px',
                        borderTop: `1px solid ${colors.border}`,
                        borderLeft: `1px solid ${colors.border}`,
                        ':nth-of-type(7n+1)': { borderLeft: 'none' },
                        cursor: clickable ? 'pointer' : 'default',
                        // Days outside the month are marked by a tinted
                        // cell, not by fading the text below AA contrast.
                        bgcolor: inMonth
                          ? today
                            ? colors.primarySoft
                            : colors.surface
                          : colors.surface2,
                        ':hover': clickable
                          ? { bgcolor: colors.surface2 }
                          : undefined,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '3px',
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: 11.5,
                          fontWeight: today ? 700 : 500,
                          color: today
                            ? colors.primary
                            : inMonth
                              ? colors.heading
                              : colors.tertiary,
                          fontFamily: colors.fontMono,
                        }}
                      >
                        {day.getDate()}
                      </Typography>
                      <Box
                        sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '3px',
                        }}
                      >
                        {avails.slice(0, 3).map((a) => {
                          const isCellPast = past;
                          const s = pillStyleFor(a, isCellPast);
                          const startStr = getDate(a.start);
                          const endStr = getDate(a.end);
                          const label = a.full_day
                            ? 'Full day'
                            : `${startStr === dayStr ? getTime(a.start) : '00:00'} – ${endStr === dayStr ? getTime(a.end) : '23:59'}`;
                          return (
                            <Box
                              key={a.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                openEdit(a);
                              }}
                              sx={{
                                bgcolor: s.bgcolor,
                                color: s.color,
                                border: s.border,
                                borderRadius: colors.radii.sm,
                                fontSize: 10.5,
                                fontWeight: 500,
                                fontFamily: colors.fontMono,
                                padding: '1px 6px',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                cursor: 'pointer',
                              }}
                            >
                              {label}
                            </Box>
                          );
                        })}
                        {avails.length > 3 && (
                          <Typography
                            sx={{
                              fontSize: 10,
                              color: colors.secondary,
                              pl: '2px',
                            }}
                          >
                            +{avails.length - 3} more
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            </Box>
          )}
        </SectionCard>

        {/* Side column: upcoming list + legend */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <SectionCard title="Upcoming availability">
            {loading ? (
              <LoadingState label="Loading…" size={20} />
            ) : upcoming.length === 0 ? (
              <EmptyState
                icon="calendar-check"
                title="No upcoming availability"
                body="Add a block to tell the scheduler when you can work."
              />
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                {upcoming.map((a) => {
                  const recurring = a.repeat !== RepeatOptions.None;
                  return (
                    <Box
                      key={a.id}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1,
                        py: 0.5,
                        borderBottom: `1px solid ${colors.border}`,
                        ':last-child': { borderBottom: 'none' },
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 0.25,
                        }}
                      >
                        <Typography
                          sx={{
                            fontSize: 13,
                            fontWeight: 600,
                            color: colors.heading,
                          }}
                        >
                          {formatDate(getDate(a.start))}
                          {getDate(a.start) !== getDate(a.end)
                            ? ` – ${formatDate(getDate(a.end))}`
                            : ''}
                        </Typography>
                        <Typography
                          sx={{
                            fontSize: 12,
                            color: colors.secondary,
                            fontFamily: colors.fontMono,
                          }}
                        >
                          {a.full_day
                            ? 'Full day'
                            : `${getTime(a.start)} – ${getTime(a.end)}`}
                        </Typography>
                      </Box>
                      {recurring ? (
                        <Badge tone="primary">Recurring</Badge>
                      ) : (
                        <Badge tone="success">One-off</Badge>
                      )}
                    </Box>
                  );
                })}
              </Box>
            )}
          </SectionCard>

          <SectionCard title="Legend">
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
              <LegendRow
                swatch={
                  <Box
                    sx={{
                      ...pillStyleFor(
                        { repeat: RepeatOptions.Weekly } as AvailabilityEntry,
                        false,
                      ),
                      borderRadius: colors.radii.sm,
                      padding: '2px 8px',
                      fontSize: 11,
                      fontFamily: colors.fontMono,
                    }}
                  >
                    06:00 – 16:00
                  </Box>
                }
                label="Recurring series"
              />
              <LegendRow
                swatch={
                  <Box
                    sx={{
                      ...pillStyleFor(
                        { repeat: RepeatOptions.None } as AvailabilityEntry,
                        false,
                      ),
                      borderRadius: colors.radii.sm,
                      padding: '2px 8px',
                      fontSize: 11,
                      fontFamily: colors.fontMono,
                    }}
                  >
                    06:00 – 16:00
                  </Box>
                }
                label="One-off block"
              />
              <LegendRow
                swatch={
                  <Box
                    sx={{
                      ...pillStyleFor(
                        { repeat: RepeatOptions.None } as AvailabilityEntry,
                        true,
                      ),
                      borderRadius: colors.radii.sm,
                      padding: '2px 8px',
                      fontSize: 11,
                      fontFamily: colors.fontMono,
                    }}
                  >
                    06:00 – 16:00
                  </Box>
                }
                label="Past availability"
              />
              <LegendRow
                swatch={<Badge tone="neutral">Unavailable</Badge>}
                label="No availability that day"
              />
            </Box>
          </SectionCard>
        </Box>
      </Box>

      {/* Add / edit availability modal */}
      <AddAvailabilityModal
        open={modalOpen}
        date={modalDate}
        availability={editing}
        availabilities={availabilities}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
          setModalDate(null);
        }}
        onSaved={handleSaved}
        onDeleteAvailability={(id, deleteAll) =>
          void handleDelete(id, deleteAll)
        }
        onEditExisting={(a) => {
          const parent = a.parent_id
            ? availabilities.find((x) => x.id === a.parent_id)
            : null;
          const target = parent ?? a;
          setEditing({ ...target });
          setModalDate(new Date(getDate(target.start)));
        }}
      />

      {/* Delete-with-recurrence modal */}
      <DeleteRecurrenceModal
        open={deleteTarget !== null}
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={(deleteAll) => {
          if (deleteTarget) void handleDelete(deleteTarget.id, deleteAll);
        }}
      />

      {/* Inline trigger for the recurrence-delete modal from within cards: not
          used directly here because deletes flow through the add modal, but
          kept available so the feature is self-contained. */}
      <Box sx={{ display: 'none' }} />
    </Box>
  );
};

// ---- Add / edit availability modal ----------------------------------------

interface AddAvailabilityModalProps {
  open: boolean;
  date: Date | null;
  availability?: AvailabilityEntry | null;
  availabilities: AvailabilityEntry[];
  onClose: () => void;
  onSaved: () => void;
  onDeleteAvailability: (id: string, deleteAll: boolean) => void;
  onEditExisting: (availability: AvailabilityEntry) => void;
}

const AddAvailabilityModal = ({
  open,
  date,
  availability,
  availabilities,
  onClose,
  onSaved,
  onDeleteAvailability,
  onEditExisting,
}: AddAvailabilityModalProps) => {
  const user = getUser();
  const isEditMode = !!availability?.id;

  const [fullDay, setFullDay] = useState(false);
  const [multiDay, setMultiDay] = useState(false);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [startDate, setStartDate] = useState<Date | null>(date);
  const [endDate, setEndDate] = useState<Date | null>(date);
  const [repeat, setRepeat] = useState<RepeatOptions>(RepeatOptions.None);
  const [repeatEnd, setRepeatEnd] = useState<Date | null>(null);

  const [startDateStr, setStartDateStr] = useState('');
  const [endDateStr, setEndDateStr] = useState('');
  const [repeatEndStr, setRepeatEndStr] = useState('');

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete-recurrence confirmation when deleting an existing overlap.
  const [pendingDelete, setPendingDelete] = useState<AvailabilityEntry | null>(
    null,
  );

  // Initialise form fields whenever the modal opens or target changes.
  useEffect(() => {
    if (!open) return;
    const state = getInitialAvailabilityState(date, availability);
    setStartDate(state.startDate);
    setEndDate(state.endDate);
    setStartTime(state.startTime);
    setEndTime(state.endTime);
    setFullDay(state.fullDay);
    setRepeat(state.repeat);
    setRepeatEnd(state.repeatEnd);
    setMultiDay(state.multiDay);
    setError('');
  }, [open, availability, date]);

  useEffect(() => {
    setStartDateStr(startDate ? formatDateForInput(startDate) : '');
  }, [startDate]);

  useEffect(() => {
    setEndDateStr(endDate ? formatDateForInput(endDate) : '');
  }, [endDate]);

  useEffect(() => {
    setRepeatEndStr(repeatEnd ? formatDateForInput(repeatEnd) : '');
  }, [repeatEnd]);

  useEffect(() => {
    if (!multiDay && startDate) setEndDate(startDate);
  }, [startDate, multiDay]);

  // Weekday/Weekend repeats shift the start date to the first valid day.
  useEffect(() => {
    if (!startDate) return;
    const { newDate, message } = shiftDateForRepeat(startDate, repeat);
    if (newDate.getTime() !== startDate.getTime()) {
      setStartDate(newDate);
      if (message) setError(message);
    }
  }, [repeat, startDate]);

  const handleFullDayChange = (checked: boolean) => {
    setFullDay(checked);
    handleFullDayToggle(checked, setStartTime, setEndTime);
  };

  const handleMultiDayChange = (checked: boolean) => {
    setMultiDay(checked);
    handleMultiDayToggle(checked, startDate, setEndDate);
  };

  // Existing availabilities that overlap the chosen start date — shown so the
  // user can edit or delete them before adding a conflicting block.
  const overlapping = useMemo(() => {
    if (!startDate) return [];
    const ref = startOfDay(startDate);
    return availabilities.filter((a) => {
      const start = startOfDay(new Date(getDate(a.start)));
      const end = endOfDay(new Date(getDate(a.end)));
      return start <= ref && end >= ref;
    });
  }, [availabilities, startDate]);

  const handleSave = async () => {
    if (!user?.id) {
      setError('No user found');
      return;
    }
    if (!user?.company_id) {
      setError('No company found for user');
      return;
    }
    if (!startDate || !endDate) {
      setError('Please select start and end dates');
      return;
    }

    const payload: NewAvailability = {
      start: combineDateAndTime(formatDateForInput(startDate), startTime),
      end: combineDateAndTime(formatDateForInput(endDate), endTime),
      full_day: fullDay,
      repeat,
      repeat_end:
        repeat !== RepeatOptions.None && repeatEnd
          ? combineDateAndTime(
              formatDateForInput(repeatEnd),
              DefaultWorkTimes.dayEnd,
            )
          : undefined,
      parent_id: availability?.parent_id,
    };

    setSaving(true);
    setError('');
    try {
      if (isEditMode && availability) {
        await updateAvailability({ ...payload, id: availability.id });
      } else {
        await createAvailability(payload);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const inputSx = {
    '& .MuiOutlinedInput-notchedOutline': { borderColor: colors.border },
    '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: colors.primary },
    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
      borderColor: colors.primary,
    },
    '& .MuiOutlinedInput-input': {
      color: colors.heading,
      fontFamily: colors.fontMono,
    },
    '& .MuiInputLabel-root': { color: colors.secondary },
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={isEditMode ? 'Edit availability' : 'Add availability'}
        size="md"
        foot={
          <>
            <Button onClick={onClose} sx={ghostButtonSx}>
              Cancel
            </Button>
            <Button
              onClick={() => void handleSave()}
              disabled={saving}
              sx={primaryButtonSx}
            >
              {saving
                ? 'Saving…'
                : isEditMode
                  ? 'Save changes'
                  : 'Add availability'}
            </Button>
          </>
        }
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {/* Toggles */}
          <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Toggle checked={fullDay} onChange={handleFullDayChange} />
              <Typography sx={{ fontSize: 13, color: colors.heading }}>
                {fullDay ? DayOptions.full : DayOptions.custom}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Toggle checked={multiDay} onChange={handleMultiDayChange} />
              <Typography sx={{ fontSize: 13, color: colors.heading }}>
                {multiDay ? DayOptions.multi : DayOptions.single}
              </Typography>
            </Box>
          </Box>

          {/* Existing overlapping blocks */}
          {overlapping.length > 0 && (
            <Callout tone="info" title="Existing availability on this date">
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {overlapping.map((a) => {
                  const recurring =
                    a.repeat !== RepeatOptions.None && !a.parent_id;
                  return (
                    <Box
                      key={a.id}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1,
                        flexWrap: 'wrap',
                      }}
                    >
                      <Box
                        sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                      >
                        <Typography
                          sx={{
                            fontSize: 13,
                            color: colors.heading,
                            fontFamily: colors.fontMono,
                          }}
                        >
                          {a.full_day
                            ? 'Full day'
                            : `${getTime(a.start)} – ${getTime(a.end)}`}
                        </Typography>
                        {recurring && <Badge tone="primary">Recurring</Badge>}
                      </Box>
                      <Box sx={{ display: 'flex', gap: 0.5 }}>
                        {!checkPast(new Date(a.end)) && (
                          <Button
                            size="small"
                            sx={ghostButtonSx}
                            onClick={() => onEditExisting(a)}
                          >
                            Edit
                          </Button>
                        )}
                        {!checkPast(new Date(a.end)) && (
                          <Button
                            size="small"
                            sx={dangerButtonSx}
                            onClick={() => {
                              if (recurring) {
                                setPendingDelete(a);
                              } else {
                                onDeleteAvailability(a.id, false);
                              }
                            }}
                          >
                            Delete
                          </Button>
                        )}
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            </Callout>
          )}

          {/* Date period */}
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Box sx={{ flex: 1 }}>
              <Field label="Start date">
                <TextField
                  type="date"
                  value={startDateStr}
                  onChange={(e) => setStartDateStr(e.target.value)}
                  onBlur={() => setStartDate(parseDateFromInput(startDateStr))}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  sx={inputSx}
                />
              </Field>
            </Box>
            <Box sx={{ flex: 1 }}>
              <Field label="End date">
                <TextField
                  type="date"
                  value={endDateStr}
                  onChange={(e) => setEndDateStr(e.target.value)}
                  onBlur={() => setEndDate(parseDateFromInput(endDateStr))}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  sx={inputSx}
                  disabled={!multiDay}
                />
              </Field>
            </Box>
          </Box>

          {/* Times */}
          {!fullDay && (
            <Box sx={{ display: 'flex', gap: 1.5 }}>
              <Box sx={{ flex: 1 }}>
                <Field label="Start time">
                  <TextField
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    sx={inputSx}
                  />
                </Field>
              </Box>
              <Box sx={{ flex: 1 }}>
                <Field label="End time">
                  <TextField
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    sx={inputSx}
                  />
                </Field>
              </Box>
            </Box>
          )}

          {/* Recurrence */}
          <Field label="Repeat">
            <Select
              value={repeat}
              onChange={(e) => setRepeat(e.target.value as RepeatOptions)}
              fullWidth
              sx={{
                ...inputSx,
                '& .MuiSelect-select': {
                  color: colors.heading,
                  fontFamily: colors.fontMono,
                },
              }}
            >
              {Object.values(RepeatOptions).map((option) => (
                <MenuItem key={option} value={option}>
                  {option}
                </MenuItem>
              ))}
            </Select>
          </Field>

          {repeat !== RepeatOptions.None && (
            <Field
              label="Repeat ends on"
              hint="Series repeats until this date."
            >
              <TextField
                type="date"
                value={repeatEndStr}
                onChange={(e) => setRepeatEndStr(e.target.value)}
                onBlur={() => setRepeatEnd(parseDateFromInput(repeatEndStr))}
                fullWidth
                InputLabelProps={{ shrink: true }}
                sx={inputSx}
              />
            </Field>
          )}

          {error && (
            <Callout tone="warn" title="Heads up">
              {error}
            </Callout>
          )}
        </Box>
      </Modal>

      <DeleteRecurrenceModal
        open={pendingDelete !== null}
        target={pendingDelete}
        onClose={() => setPendingDelete(null)}
        onConfirm={(deleteAll) => {
          if (pendingDelete) onDeleteAvailability(pendingDelete.id, deleteAll);
          setPendingDelete(null);
        }}
      />
    </>
  );
};

// ---- Delete-with-recurrence modal -----------------------------------------

interface DeleteRecurrenceModalProps {
  open: boolean;
  target: AvailabilityEntry | null;
  onClose: () => void;
  onConfirm: (deleteAll: boolean) => void;
}

const DeleteRecurrenceModal = ({
  open,
  target,
  onClose,
  onConfirm,
}: DeleteRecurrenceModalProps) => {
  const [deleteAll, setDeleteAll] = useState(false);

  useEffect(() => {
    if (open) setDeleteAll(false);
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Delete availability"
      size="sm"
      foot={
        <>
          <Button onClick={onClose} sx={ghostButtonSx}>
            Cancel
          </Button>
          <Button onClick={() => onConfirm(deleteAll)} sx={dangerButtonSx}>
            Confirm delete
          </Button>
        </>
      }
    >
      <Typography sx={{ fontSize: 13, color: colors.text, mb: 2 }}>
        Do you want to delete only this availability
        {target ? ` on ${formatDate(getDate(target.start))}` : ''} or all
        repeats in the series?
      </Typography>
      <ToggleButtonGroup
        value={deleteAll ? 'all' : 'single'}
        exclusive
        onChange={(_, value: string | null) => {
          if (value !== null) setDeleteAll(value === 'all');
        }}
        sx={{ display: 'flex', gap: 1 }}
      >
        <ToggleButton
          value="single"
          sx={recurrenceToggleSx(deleteAll === false)}
        >
          Delete this one
        </ToggleButton>
        <ToggleButton value="all" sx={recurrenceToggleSx(deleteAll === true)}>
          Delete all in series
        </ToggleButton>
      </ToggleButtonGroup>
    </Modal>
  );
};

// ---- Small helpers --------------------------------------------------------

const LegendRow = ({
  swatch,
  label,
}: {
  swatch: React.ReactNode;
  label: string;
}) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
    <Box sx={{ minWidth: 96, display: 'flex' }}>{swatch}</Box>
    <Typography sx={{ fontSize: 12.5, color: colors.secondary }}>
      {label}
    </Typography>
  </Box>
);

// Shared button styles (inline sx only).
const primaryButtonSx = {
  bgcolor: colors.primary,
  color: colors.surface,
  textTransform: 'none',
  fontSize: 13,
  fontWeight: 600,
  boxShadow: 'none',
  ':hover': { bgcolor: colors.primaryHover },
  ':disabled': { bgcolor: colors.surface3, color: colors.secondary },
};

const ghostButtonSx = {
  color: colors.heading,
  bgcolor: colors.surface,
  border: `1px solid ${colors.border}`,
  textTransform: 'none',
  fontSize: 13,
  fontWeight: 500,
  boxShadow: 'none',
  ':hover': { bgcolor: colors.surface2, borderColor: colors.borderStrong },
};

const dangerButtonSx = {
  color: colors.error,
  bgcolor: colors.surface,
  border: `1px solid ${colors.error}`,
  textTransform: 'none',
  fontSize: 13,
  fontWeight: 500,
  boxShadow: 'none',
  ':hover': { bgcolor: colors.error, color: colors.surface },
};

const recurrenceToggleSx = (active: boolean) => ({
  color: active ? colors.surface : colors.heading,
  bgcolor: active ? colors.primary : colors.surface,
  border: `1px solid ${colors.primary}`,
  textTransform: 'none',
  fontSize: 13,
  flex: 1,
  ':hover': {
    bgcolor: active ? colors.primaryHover : colors.surface2,
  },
});

export default Availability;
