import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, InputBase, Stack } from '@mui/material';
import { colors } from '../../theme/colors';
import { formatShortcut } from '../../utils/platform';
import Icon from '../ui/Icon';
import Kbd from '../ui/Kbd';
import { COMMANDS, type CommandEntry } from './navConfig';

// `.cmd-overlay` — ⌘K command palette. Filters Navigate/Actions entries by
// query, supports arrow-key navigation and Enter to run. Each entry is a
// route navigation. Esc closes; backdrop click closes.
export default function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo<CommandEntry[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMANDS;
    return COMMANDS.filter((c) => c.label.toLowerCase().includes(q));
  }, [query]);

  // Reset query + selection each time the palette opens.
  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      const t = setTimeout(() => inputRef.current?.focus(), 0);
      return () => clearTimeout(t);
    }
  }, [open]);

  // Keep the active index in range as the filtered list changes.
  useEffect(() => {
    if (active >= filtered.length) setActive(0);
  }, [filtered.length, active]);

  if (!open) return null;

  const run = (entry: CommandEntry) => {
    navigate(entry.path);
    onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const entry = filtered[active];
      if (entry) run(entry);
    }
  };

  // Group filtered entries preserving COMMANDS order.
  const groups: { label: 'Navigate' | 'Actions'; items: CommandEntry[] }[] = [];
  for (const g of ['Navigate', 'Actions'] as const) {
    const items = filtered.filter((c) => c.group === g);
    if (items.length) groups.push({ label: g, items });
  }

  let flatIndex = -1;

  return (
    <Box
      onClick={onClose}
      sx={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(24,24,27,0.5)',
        display: 'grid',
        placeItems: 'start center',
        zIndex: 200,
        paddingTop: '12vh',
      }}
    >
      <Box
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
        sx={{
          width: '100%',
          maxWidth: 560,
          backgroundColor: colors.surface,
          border: `1px solid ${colors.border}`,
          borderRadius: colors.radii.lg,
          boxShadow: colors.shadowModal,
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '14px 16px',
            borderBottom: `1px solid ${colors.border}`,
          }}
        >
          <Icon name="search" size={16} sx={{ color: colors.tertiary }} />
          <InputBase
            inputRef={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages or run a command…"
            fullWidth
            sx={{
              fontSize: 15,
              color: colors.heading,
              '& input': { padding: 0 },
            }}
          />
          <Kbd>Esc</Kbd>
        </Box>
        <Box sx={{ maxHeight: 360, overflowY: 'auto', padding: '6px' }}>
          {groups.length === 0 && (
            <Box
              sx={{
                padding: '16px 10px',
                color: colors.secondary,
                fontSize: 13,
              }}
            >
              No commands match “{query}”.
            </Box>
          )}
          {groups.map((group) => (
            <Box key={group.label}>
              <Typography
                sx={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: colors.tertiary,
                  padding: '8px 10px 4px',
                }}
              >
                {group.label}
              </Typography>
              {group.items.map((entry) => {
                flatIndex += 1;
                const isActive = flatIndex === active;
                const idx = flatIndex;
                return (
                  <Box
                    key={`${group.label}-${entry.label}`}
                    onClick={() => run(entry)}
                    onMouseEnter={() => setActive(idx)}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px 10px',
                      borderRadius: colors.radii.sm,
                      cursor: 'pointer',
                      fontSize: 13,
                      color: isActive ? colors.heading : colors.text,
                      backgroundColor: isActive
                        ? colors.surface2
                        : 'transparent',
                    }}
                  >
                    <Icon
                      name={entry.icon}
                      size={16}
                      color={isActive ? colors.heading : colors.secondary}
                    />
                    <Box sx={{ flex: 1 }}>{entry.label}</Box>
                    {entry.hint && (
                      <Typography
                        component="span"
                        sx={{ color: colors.tertiary, fontSize: 11 }}
                      >
                        {entry.hint}
                      </Typography>
                    )}
                    {entry.kbd && (
                      <Typography
                        component="span"
                        sx={{
                          fontFamily: colors.fontMono,
                          fontSize: 10.5,
                          color: colors.tertiary,
                        }}
                      >
                        {formatShortcut(entry.kbd)}
                      </Typography>
                    )}
                  </Box>
                );
              })}
            </Box>
          ))}
        </Box>
        <Box
          sx={{
            padding: '8px 12px',
            borderTop: `1px solid ${colors.border}`,
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            fontSize: 11,
            color: colors.tertiary,
            backgroundColor: colors.surface2,
          }}
        >
          <Stack direction="row" spacing={0.5} alignItems="center">
            <Icon name="arrow-right" size={12} /> open
          </Stack>
          <Stack direction="row" spacing={0.5} alignItems="center">
            <Kbd>↑↓</Kbd> move
          </Stack>
          <Stack direction="row" spacing={0.5} alignItems="center">
            <Kbd>↵</Kbd> select
          </Stack>
        </Box>
      </Box>
    </Box>
  );
}
