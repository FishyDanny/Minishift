/**
 * The in-app notifications centre (#2): what staff and managers are told, in
 * the bell. Built from shift audit events, so the events and the people they
 * concern are exactly those the audit trail records.
 */

export const NOTIFICATION_TYPES = [
  'shift_assigned',
  'shift_changed',
  'shift_removed',
  'trade_offer_received',
  'trade_owner_accepted',
  'trade_approved',
  'trade_rejected',
  'bid_awarded',
  'bid_lost',
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/**
 * The ones worth an email as well as the bell: the outcome of something the
 * person asked for (a trade, a bid), and a change to a shift they hold after
 * the week was published. Everything else is in-app only.
 */
export const CRITICAL_NOTIFICATION_TYPES: readonly NotificationType[] = [
  'shift_assigned',
  'shift_changed',
  'shift_removed',
  'trade_approved',
  'trade_rejected',
  'bid_awarded',
  'bid_lost',
];

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  /** An in-app path, or null. */
  link: string | null;
  createdAt: string;
  readAt: string | null;
}

export interface NotificationList {
  notifications: AppNotification[];
  unread: number;
  /** Pass back as `before` for older notifications; null when there are none. */
  nextBefore: string | null;
}
