import { useCallback, useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Box,
  Button,
  IconButton,
  Popover,
  Stack,
  Typography,
} from '@mui/material';
import { colors } from '../../theme/colors';
import Icon from '../ui/Icon';
import {
  getNotifications,
  getUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../api/notifications.api';
import { nextPollDelay } from './pollDelay';
import type { AppNotification } from '@shared/types/notification.types';

const ago = (iso: string): string => {
  const minutes = Math.max(
    0,
    Math.round((Date.now() - Date.parse(iso)) / 60_000),
  );
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
};

/**
 * The bell in the top bar (#2): an unread count, polled once a minute while
 * the tab is visible, and a list of the person's own notifications.
 */
export default function NotificationBell() {
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [older, setOlder] = useState<string | null>(null);
  const failures = useRef(0);

  // Poll the count. Waits while the tab is hidden and asks again the moment
  // it is shown, so a backgrounded tab costs the server nothing.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    const tick = async (): Promise<void> => {
      if (stopped) return;
      if (document.visibilityState === 'hidden') {
        timer = setTimeout(() => void tick(), nextPollDelay(0));
        return;
      }
      try {
        setUnread(await getUnreadCount());
        failures.current = 0;
      } catch {
        failures.current += 1;
      }
      if (!stopped) {
        timer = setTimeout(() => void tick(), nextPollDelay(failures.current));
      }
    };
    const onVisible = (): void => {
      if (document.visibilityState === 'visible') {
        if (timer) clearTimeout(timer);
        void tick();
      }
    };

    void tick();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const load = useCallback(async (before: string | null) => {
    try {
      const page = await getNotifications(before);
      setItems((prev) =>
        before ? [...prev, ...page.notifications] : page.notifications,
      );
      setOlder(page.nextBefore);
      setUnread(page.unread);
    } catch {
      // The count keeps polling; an empty list says nothing is wrong.
    }
  }, []);

  const open = (e: MouseEvent<HTMLElement>) => {
    setAnchor(e.currentTarget);
    void load(null);
  };

  const choose = async (n: AppNotification) => {
    if (!n.readAt) {
      setItems((prev) =>
        prev.map((p) =>
          p.id === n.id ? { ...p, readAt: new Date().toISOString() } : p,
        ),
      );
      setUnread((u) => Math.max(0, u - 1));
      markNotificationRead(n.id).catch(() => undefined);
    }
    setAnchor(null);
    if (n.link) navigate(n.link);
  };

  const readAll = async () => {
    setItems((prev) =>
      prev.map((p) => ({ ...p, readAt: p.readAt ?? new Date().toISOString() })),
    );
    setUnread(0);
    await markAllNotificationsRead().catch(() => undefined);
  };

  return (
    <>
      <IconButton
        onClick={open}
        size="small"
        aria-label={
          unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'
        }
      >
        <Badge color="error" badgeContent={unread} max={99}>
          <Icon name="bell" size={18} />
        </Badge>
      </IconButton>
      <Popover
        open={anchor !== null}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Box
          sx={{
            width: { xs: 300, sm: 360 },
            maxHeight: 420,
            overflowY: 'auto',
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            sx={{ p: '10px 14px', borderBottom: `1px solid ${colors.border}` }}
          >
            <Typography
              sx={{
                flex: 1,
                fontSize: 13.5,
                fontWeight: 600,
                color: colors.heading,
              }}
            >
              Notifications
            </Typography>
            <Button
              size="small"
              onClick={() => void readAll()}
              disabled={unread === 0}
            >
              Mark all as read
            </Button>
          </Stack>
          {items.length === 0 ? (
            <Typography sx={{ p: 2, fontSize: 13, color: colors.secondary }}>
              Nothing yet. Changes to your shifts, trades and bids show up here.
            </Typography>
          ) : (
            items.map((n) => (
              <Box
                key={n.id}
                component="button"
                type="button"
                onClick={() => void choose(n)}
                sx={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  cursor: 'pointer',
                  font: 'inherit',
                  border: 0,
                  borderBottom: `1px solid ${colors.border}`,
                  p: '10px 14px',
                  backgroundColor: n.readAt ? 'transparent' : colors.surface2,
                  '&:hover': { backgroundColor: colors.surface3 },
                }}
              >
                <Typography
                  sx={{
                    fontSize: 13,
                    fontWeight: n.readAt ? 500 : 700,
                    color: colors.heading,
                  }}
                >
                  {n.title}
                </Typography>
                <Typography sx={{ fontSize: 12.5, color: colors.text }}>
                  {n.body}
                </Typography>
                <Typography sx={{ fontSize: 11.5, color: colors.tertiary }}>
                  {ago(n.createdAt)}
                </Typography>
              </Box>
            ))
          )}
          {older && (
            <Box sx={{ p: 1, textAlign: 'center' }}>
              <Button size="small" onClick={() => void load(older)}>
                Show older
              </Button>
            </Box>
          )}
        </Box>
      </Popover>
    </>
  );
}
