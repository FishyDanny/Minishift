export interface ComplianceLimit {
  value: string;
  label: string;
  detail: string;
}

export interface EarlyAccessPoint {
  title: string;
  detail: string;
}

export interface ProductFeature {
  number: string;
  title: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
  /** True for answers about what Minishift does not do. They start open. */
  scopeLimit?: boolean;
}

export const COMPLIANCE_LIMITS: readonly ComplianceLimit[] = [
  {
    value: '12h',
    label: 'daily cap',
    detail: 'A shift cannot push someone past the documented daily limit.',
  },
  {
    value: '152h',
    label: 'monthly cap',
    detail: 'The solver checks the documented monthly hours limit.',
  },
  {
    value: '10h',
    label: 'rest between days',
    detail: 'Consecutive-day shifts preserve the documented rest window.',
  },
];

/** Where early access feedback goes. The product app uses the same address. */
export const FEEDBACK_EMAIL = 'hello.campsitestudio@gmail.com';

/**
 * Minishift is a free early access build: no billing is set up, so there are
 * no prices, tiers or plan names on this site. Nothing here promises anything
 * about future pricing.
 */
export const EARLY_ACCESS_POINTS: readonly EarlyAccessPoint[] = [
  {
    title: 'Nothing to pay',
    detail:
      "There's no billing set up, so there's nothing to pay and no card to enter.",
  },
  {
    title: 'Every feature included',
    detail:
      'Rostering, availability, swaps, bidding and the HR tools are all included while Minishift is in early access.',
  },
  {
    title: 'Still being worked on',
    detail:
      'Things may change as the product is built out. Feedback is welcome by email.',
  },
];

export const EARLY_ACCESS_INCLUDES: readonly string[] = [
  'Auto-scheduler and compliance limits',
  'Availability, shift swaps and bidding',
  'Roster templates and invite-code onboarding',
  'Policies, acknowledgements and onboarding checklists',
];

export const FEATURES: readonly ProductFeature[] = [
  {
    number: '01',
    title: 'The solver refuses an invalid roster',
    description:
      'Minishift applies the documented 12-hour, 152-hour and 10-hour limits while it builds the week, before a manager publishes it.',
  },
  {
    number: '02',
    title: 'Staff handle availability and swaps in one place',
    description:
      'Employees submit availability, offer shifts for trade and bid on open work. Managers keep approval control and a clear record.',
  },
  {
    number: '03',
    title: 'New starters join with a code',
    description:
      'Invite-code onboarding puts each person in the right company and role without the owner rebuilding profiles by hand.',
  },
  {
    number: '04',
    title: 'Everyone sees only their own part of the roster',
    description:
      'Four roles — employee, team leader, manager and admin — each with scoped permissions. Casual staff see their shifts; managers see the whole week.',
  },
  {
    number: '05',
    title: 'The people paperwork sits beside the roster',
    description:
      'Policies, acknowledgements, onboarding, offboarding and employee profiles are included during early access.',
  },
];

export const FAQS: readonly FaqItem[] = [
  {
    question: 'What does Minishift cost?',
    answer:
      "Nothing. Minishift is a free early access build. There's no billing set up, so there's nothing to pay and no card to enter, and every feature is included while it's in early access.",
  },
  {
    question: 'Does Minishift interpret every modern award?',
    answer:
      'No. Minishift enforces the documented 12-hour daily cap, 152-hour monthly cap and 10-hour rest requirement in its solver. It does not replace award interpretation, payroll advice or legal advice; confirm the conditions that apply to your workplace.',
    scopeLimit: true,
  },
  {
    question: 'Will Minishift change?',
    answer: `Yes. It's still being worked on, so features may change. Feedback is welcome at ${FEEDBACK_EMAIL}.`,
  },
  {
    question: 'Does Minishift do payroll, time clocks or award interpretation?',
    answer:
      'No. Minishift builds the roster and enforces the hour and rest limits you configure. It does not calculate pay, run a time clock or interpret modern awards, and it is not presented as a substitute for payroll or legal advice.',
    scopeLimit: true,
  },
  {
    question: 'Can staff swap shifts themselves?',
    answer:
      'Staff can offer shifts for trade and bid on open shifts in the app. Managers keep approval control before the roster changes.',
  },
  {
    question: 'How big a team is it for?',
    answer:
      'Minishift is built for teams of roughly 5 to 100 shift staff. It is not presented as an enterprise product for larger teams.',
  },
  {
    question: 'Is product data hosted in Australia?',
    answer:
      "Minishift has not yet published its production hosting region; it will be stated in the product's Privacy Policy. The marketing site itself stores no account or roster data.",
  },
];
