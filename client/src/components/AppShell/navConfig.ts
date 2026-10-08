import { Role } from '@shared/types/user.types';
import { EARLY_ACCESS } from '../../earlyAccess';
import type { IconName } from '../ui/icons';

export type NavTag = 'pro' | 'premium';

// During free early access every feature is included, so nothing carries a
// plan badge and /billing is the early access page, which anyone can read.
const PRO_TAG: NavTag | undefined = EARLY_ACCESS ? undefined : 'pro';
const BILLING_LABEL = EARLY_ACCESS ? 'Early access' : 'Billing';
const BILLING_ROLES: Role[] | undefined = EARLY_ACCESS
  ? undefined
  : [Role.Admin];

export interface NavItem {
  label: string;
  icon: IconName;
  path: string;
  /** Keyboard shortcut shown in the sidebar and matched by the command palette. */
  kbd?: string;
  /** Styled plan badge (Pro / Premium). */
  tag?: NavTag;
  /** Roles allowed to see this item. Omit to show to every role. */
  roles?: Role[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

// Single source of truth for the sidebar, the topbar page title and the
// command palette. Mirrors mockups/app.html sidebar nav 1:1 (Mockup Index
// excluded — it links to static HTML, not the React app).
export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workforce',
    items: [
      { label: 'Dashboard', icon: 'home', path: '/dashboard', kbd: '⌘1' },
      {
        label: 'Roster',
        icon: 'calendar',
        path: '/roster',
        kbd: '⌘2',
        roles: [Role.TeamLeader, Role.Manager, Role.Admin],
      },
      {
        label: 'Auto-Scheduler',
        icon: 'zap',
        path: '/scheduler',
        kbd: '⌘G',
        roles: [Role.Manager, Role.Admin],
      },
      { label: 'Shift Trading', icon: 'repeat', path: '/shift-trading' },
      { label: 'Shift Bidding', icon: 'target', path: '/bidding' },
      { label: 'Timecards', icon: 'clock', path: '/timecards' },
      { label: 'Availability', icon: 'calendar-check', path: '/availability' },
      {
        label: 'Templates',
        icon: 'list',
        path: '/shift-templates',
        roles: [Role.TeamLeader, Role.Manager, Role.Admin],
      },
      {
        label: 'Analytics',
        icon: 'activity',
        path: '/analytics',
        roles: [Role.Manager, Role.Admin],
      },
      {
        label: 'Audit trail',
        icon: 'shield-check',
        path: '/audit',
        roles: [Role.Manager, Role.Admin],
      },
    ],
  },
  {
    label: 'People',
    items: [
      {
        label: 'Employees',
        icon: 'users',
        path: '/employees',
        roles: [Role.Manager, Role.Admin],
      },
      {
        label: 'HR Center',
        icon: 'briefcase',
        path: '/hr',
        tag: PRO_TAG,
        roles: [Role.Manager, Role.Admin],
      },
      { label: 'Onboarding Portal', icon: 'grad', path: '/onboarding' },
      // Everyone: staff read and acknowledge the policies in force here, and
      // can come back to one they agreed to (#112).
      {
        label: 'Policies',
        icon: 'doc',
        path: '/policies',
        tag: PRO_TAG,
      },
      { label: 'My Profile', icon: 'id', path: '/profile' },
    ],
  },
  // The Monitor group (/monitor, /blocklist, /my-monitor) is intentionally
  // absent from the sidebar. The module is built and its routes still resolve,
  // but the live-capture agent is blocked pending Privacy Act / Surveillance
  // Devices Act sign-off (ROADMAP.md M4), so it is not offered to anyone
  // evaluating the product. Restore this group when that sign-off lands.
  {
    label: 'Account',
    items: [
      {
        label: BILLING_LABEL,
        icon: 'card',
        path: '/billing',
        roles: BILLING_ROLES,
      },
      { label: 'Settings', icon: 'gear', path: '/settings' },
    ],
  },
];

// Flatten every nav item (role-agnostic) for the command palette and title lookup.
export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

/**
 * Titles for routes that resolve but are deliberately absent from the sidebar.
 *
 * #90 removed the Monitor group from NAV_GROUPS while leaving the routes
 * mounted, which left titleForPath with nothing to match -- all three pages
 * rendered "Minishift" in the topbar. Restore these to the nav and this map
 * becomes redundant, not wrong.
 */
const UNLISTED_ROUTE_TITLES: Record<string, string> = {
  '/monitor': 'Monitor',
  '/blocklist': 'Blocklist & Consent',
  '/my-monitor': 'My Monitoring Data',
};

// Path -> display title for the topbar. Falls back to a prettified segment.
export function titleForPath(pathname: string): string {
  const exact = ALL_NAV_ITEMS.find((i) => i.path === pathname);
  if (exact) return exact.label;
  const unlisted = UNLISTED_ROUTE_TITLES[pathname];
  if (unlisted) return unlisted;
  // Match nested routes (e.g. /employees/123 -> Employees).
  const prefix = ALL_NAV_ITEMS.filter((i) =>
    pathname.startsWith(i.path + '/'),
  ).sort((a, b) => b.path.length - a.path.length)[0];
  if (prefix) return prefix.label;
  return 'Minishift';
}

export interface CommandEntry {
  label: string;
  icon: IconName;
  hint?: string;
  kbd?: string;
  path: string;
  group: 'Navigate' | 'Actions';
}

const PLAN_COMMAND: CommandEntry = {
  group: 'Actions',
  label: 'Plan and pricing',
  icon: 'card',
  path: '/billing',
};

// Command palette entries. Navigate mirrors the sidebar; Actions are the
// quick verbs from mockups/app.html command palette.
export const COMMANDS: CommandEntry[] = [
  {
    group: 'Navigate',
    label: 'Dashboard',
    icon: 'home',
    kbd: '⌘1',
    path: '/dashboard',
  },
  {
    group: 'Navigate',
    label: 'Roster',
    icon: 'calendar',
    kbd: '⌘2',
    path: '/roster',
  },
  {
    group: 'Navigate',
    label: 'Auto-Scheduler',
    icon: 'zap',
    kbd: '⌘G',
    path: '/scheduler',
  },
  {
    group: 'Navigate',
    label: 'Shift Trading',
    icon: 'repeat',
    path: '/shift-trading',
  },
  {
    group: 'Navigate',
    label: 'Shift Bidding',
    icon: 'target',
    path: '/bidding',
  },
  {
    group: 'Navigate',
    label: 'HR Center',
    icon: 'briefcase',
    hint: PRO_TAG ? 'Pro' : undefined,
    path: '/hr',
  },
  { group: 'Navigate', label: BILLING_LABEL, icon: 'card', path: '/billing' },
  { group: 'Navigate', label: 'Settings', icon: 'gear', path: '/settings' },

  {
    group: 'Actions',
    label: "Generate next week's roster",
    icon: 'zap',
    kbd: '⌘G',
    path: '/scheduler',
  },
  {
    group: 'Actions',
    label: 'Invite employee',
    icon: 'plus',
    kbd: '⌘I',
    path: '/employees',
  },
  {
    group: 'Actions',
    label: 'Publish a policy',
    icon: 'doc',
    path: '/policies',
  },
  // Nothing to choose during early access; Navigate already has the page.
  ...(EARLY_ACCESS ? [] : [PLAN_COMMAND]),
];
