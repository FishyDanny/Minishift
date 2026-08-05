import { Role } from '@shared/types/user.types';
import type { IconName } from '../ui/icons';

export type NavTag = 'pro' | 'premium';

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
      { label: 'Availability', icon: 'calendar-check', path: '/availability' },
      {
        label: 'Templates',
        icon: 'list',
        path: '/shift-templates',
        roles: [Role.TeamLeader, Role.Manager, Role.Admin],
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
        tag: 'pro',
        roles: [Role.Manager, Role.Admin],
      },
      { label: 'Onboarding Portal', icon: 'grad', path: '/onboarding' },
      { label: 'Policies', icon: 'doc', path: '/policies', tag: 'pro' },
      { label: 'My Profile', icon: 'id', path: '/profile' },
    ],
  },
  {
    label: 'Monitor',
    items: [
      {
        label: 'Monitor',
        icon: 'activity',
        path: '/monitor',
        tag: 'premium',
        roles: [Role.Manager, Role.Admin],
      },
      {
        label: 'Blocklist & Consent',
        icon: 'ban',
        path: '/blocklist',
        tag: 'premium',
        roles: [Role.Manager, Role.Admin],
      },
      { label: 'My Monitoring Data', icon: 'eye', path: '/my-monitor' },
    ],
  },
  {
    label: 'Account',
    items: [
      { label: 'Billing', icon: 'card', path: '/billing', roles: [Role.Admin] },
      { label: 'Settings', icon: 'gear', path: '/settings' },
      {
        label: 'Modals & Elements',
        icon: 'blocks',
        path: '/modals',
        roles: [Role.Admin],
      },
    ],
  },
];

// Flatten every nav item (role-agnostic) for the command palette and title lookup.
export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

// Path -> display title for the topbar. Falls back to a prettified segment.
export function titleForPath(pathname: string): string {
  const exact = ALL_NAV_ITEMS.find((i) => i.path === pathname);
  if (exact) return exact.label;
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
    hint: 'Pro',
    path: '/hr',
  },
  {
    group: 'Navigate',
    label: 'Monitor Dashboard',
    icon: 'activity',
    hint: 'Premium',
    path: '/monitor',
  },
  { group: 'Navigate', label: 'Billing', icon: 'card', path: '/billing' },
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
  { group: 'Actions', label: 'Upgrade to Pro', icon: 'card', path: '/billing' },
];
