import { FEEDBACK_EMAIL } from './content.ts';

/**
 * Data for the /compare/ page.
 *
 * Comparative advertising in Australia has to be accurate, current and
 * verifiable (Australian Consumer Law s 18). So every claim about another
 * product carries the vendor pages it came from, and anything the vendor's own
 * pages did not say is shown as NOT_STATED instead of being guessed. When a
 * vendor offers something Minishift claims for itself (blocking a swap, say),
 * that goes in the vendor's cell too, even if it sits on a different page:
 * leaving a matching capability out would make the comparison one-sided.
 * compare.test.ts enforces the sourcing rules, and that the Minishift column
 * never shows a price, plan or trial while it is a free early access build.
 *
 * The research behind each value, with verbatim quotes, is in the repository
 * at docs/COMPETITOR-COMPARISON.md. Re-check every vendor page and update
 * PRICES_CHECKED_ON before this page is deployed or changed.
 */

/** The day every vendor page below was read. */
export const PRICES_CHECKED_ON = '4 October 2026';
export const PRICES_CHECKED_ON_ISO = '2026-10-04';

/** Shown, word for word, wherever a vendor's own pages did not say. */
export const NOT_STATED = 'Not stated';

/** Where corrections go: the same address as all other feedback. */
export const CORRECTIONS_EMAIL = FEEDBACK_EMAIL;

export type ComparisonRowId =
  | 'price'
  | 'freeOption'
  | 'awards'
  | 'limits'
  | 'autoScheduling'
  | 'swaps'
  | 'leave'
  | 'mobile'
  | 'timeClock'
  | 'payroll'
  | 'hosting'
  | 'contract';

export interface ComparisonRow {
  id: ComparisonRowId;
  label: string;
}

/** What the comparison says about one product on one row. */
export interface ComparisonCell {
  /** The claim in plain words, or exactly NOT_STATED. */
  text: string;
  /**
   * The vendor pages that support the claim. At least one for every claim
   * about another product, none when the text is NOT_STATED. Minishift's own
   * cells have none: they describe this product as built.
   */
  sources?: readonly string[];
}

export interface ComparedProduct {
  name: string;
  isMinishift: boolean;
  /** Hostnames a source link may point at: the vendor's own sites. */
  vendorDomains: readonly string[];
  cells: Readonly<Record<ComparisonRowId, ComparisonCell>>;
}

export interface FitPoint {
  title: string;
  detail: string;
}

export interface FitGuidance {
  need: string;
  detail: string;
}

export const COMPARISON_ROWS: readonly ComparisonRow[] = [
  { id: 'price', label: 'Published price' },
  { id: 'freeOption', label: 'Free plan or free trial' },
  { id: 'awards', label: 'Modern award interpretation' },
  { id: 'limits', label: 'Hour, rest and break checks' },
  { id: 'autoScheduling', label: 'Auto-scheduling' },
  { id: 'swaps', label: 'Shift swaps and open shifts' },
  { id: 'leave', label: 'Leave requests' },
  { id: 'mobile', label: 'Mobile app' },
  { id: 'timeClock', label: 'Time clock and timesheets' },
  { id: 'payroll', label: 'Payroll connections' },
  { id: 'hosting', label: 'Where data is hosted' },
  { id: 'contract', label: 'Contract terms' },
];

const MINISHIFT: ComparedProduct = {
  name: 'Minishift',
  isMinishift: true,
  vendorDomains: [],
  cells: {
    price: { text: 'Free during early access. Nothing to pay, no card.' },
    freeOption: {
      text: 'Every feature is free while Minishift is in early access.',
    },
    awards: {
      text: 'No. It does not interpret awards or calculate pay.',
    },
    limits: {
      text: 'Blocks any assignment, swap, bid or edit that would break the daily, monthly or rest-between-shifts limits you set. Does not plan or check breaks.',
    },
    autoScheduling: {
      text: 'Yes. Fills open shifts within availability and your limits, spreads hours across staff, and says why a shift could not be filled.',
    },
    swaps: {
      text: 'Yes. Staff trade shifts and bid on open shifts; a manager approves.',
    },
    leave: {
      text: 'No leave requests. Staff set repeating availability instead.',
    },
    mobile: { text: 'No app. The web app works in a phone browser.' },
    timeClock: { text: 'No.' },
    payroll: { text: 'None.' },
    hosting: { text: 'Not yet published.' },
    contract: { text: 'No fee and no minimum term during early access.' },
  },
};

const DEPUTY: ComparedProduct = {
  name: 'Deputy',
  isMinishift: false,
  vendorDomains: ['deputy.com'],
  cells: {
    price: {
      text: 'From A$6.75 per user per month, excluding taxes. A$30 minimum monthly spend on monthly plans.',
      sources: ['https://www.deputy.com/au/pricing'],
    },
    freeOption: {
      text: 'Free trial of up to 31 days, no credit card.',
      sources: ['https://www.deputy.com/au'],
    },
    awards: {
      text: 'Yes, in every plan.',
      sources: ['https://www.deputy.com/au/pricing'],
    },
    limits: {
      text: 'Auto-scheduling rules can help enforce minimum rest between shifts and maximum weekly hours. Alerts when staff risk being over-scheduled, can block swaps that would cause overtime, and plans breaks.',
      sources: [
        'https://www.deputy.com/au/features/auto-scheduling',
        'https://www.deputy.com/au/award-interpretation',
        'https://www.deputy.com/au/features/shift-swapping',
      ],
    },
    autoScheduling: {
      text: 'Yes, in the A$8.75 per user plan and up.',
      sources: ['https://www.deputy.com/au/pricing'],
    },
    swaps: {
      text: 'Yes. Open shifts, swaps and offers.',
      sources: ['https://www.deputy.com/au/pricing'],
    },
    leave: {
      text: 'Yes, in every plan.',
      sources: [
        'https://help.deputy.com/hc/en-au/articles/10635847678863-Introduction-to-Leave-Management',
      ],
    },
    mobile: {
      text: 'Yes, iOS and Android.',
      sources: ['https://www.deputy.com/au/mobile'],
    },
    timeClock: {
      text: 'Yes.',
      sources: ['https://www.deputy.com/au/pricing'],
    },
    payroll: {
      text: 'Xero, MYOB, Employment Hero and Square, plus its own payroll add-on.',
      sources: [
        'https://www.deputy.com/au/integrations',
        'https://help.deputy.com/hc/en-au/articles/4694841088271-Exporting-to-Employment-Hero-formerly-KeyPay-AU',
        'https://www.deputy.com/au/pricing',
      ],
    },
    hosting: {
      text: 'AWS regions in Australia, the UK or the US.',
      sources: ['https://www.deputy.com/security'],
    },
    contract: {
      text: 'Monthly or annual. Annual plans are not refunded if cancelled early.',
      sources: ['https://www.deputy.com/au/pricing'],
    },
  },
};

const TANDA: ComparedProduct = {
  name: 'Tanda',
  isMinishift: false,
  vendorDomains: ['tanda.com.au', 'tanda.co'],
  cells: {
    price: {
      text: 'A$12.80 + GST per user per month for the HR, payroll and workforce bundle. Single modules by quote.',
      sources: ['https://www.tanda.com.au/pricing'],
    },
    freeOption: {
      text: 'Free trial set up by its team on request; length not stated.',
      sources: ['https://www.tanda.com.au/see-tanda'],
    },
    awards: {
      text: 'Yes.',
      sources: [
        'https://www.tanda.com.au/features/rostering-software-australia',
      ],
    },
    limits: {
      text: 'Roster validations warn about maximum hours and days. Its AI rostering agent applies minimum rest between shifts and break rules. Breaks can be added to shifts automatically.',
      sources: [
        'https://www.tanda.com.au/features/rostering-software-australia',
        'https://www.tanda.com.au/features/ai-roster-builder',
      ],
    },
    autoScheduling: {
      text: 'Yes. An AI rostering agent proposes a roster for review before anything is saved.',
      sources: ['https://www.tanda.com.au/features/ai-roster-builder'],
    },
    swaps: {
      text: 'Yes. Vacant shifts and shift swaps in its app.',
      sources: [
        'https://www.tanda.com.au/features/rostering-software-australia',
      ],
    },
    leave: {
      text: 'Yes.',
      sources: ['https://www.tanda.com.au/features/employee-scheduling-app'],
    },
    mobile: {
      text: 'Yes.',
      sources: ['https://www.tanda.com.au/features/employee-scheduling-app'],
    },
    timeClock: {
      text: 'Yes.',
      sources: ['https://www.tanda.com.au/pricing'],
    },
    payroll: {
      text: 'Its own payroll, plus Xero, MYOB, Employment Hero and Square connections.',
      sources: [
        'https://www.tanda.com.au/pricing',
        'https://www.tanda.com.au/browse-integrations-partners',
      ],
    },
    hosting: {
      text: 'AWS Sydney for Australian accounts.',
      sources: [
        'https://help.tanda.co/en/articles/3713561-infrastructure-application-security',
      ],
    },
    contract: {
      text: "A fixed initial term that renews automatically; 30 days' notice to end it.",
      sources: ['https://tanda.com.au/terms/master'],
    },
  },
};

const ROSTERELF: ComparedProduct = {
  name: 'RosterElf',
  isMinishift: false,
  vendorDomains: ['rosterelf.com'],
  cells: {
    price: {
      text: 'From A$8 per employee per month billed monthly, or A$6 billed annually, + GST. Minimum 3 staff monthly, 10 annually.',
      sources: ['https://www.rosterelf.com/pricing'],
    },
    freeOption: {
      text: '15-day free trial, no credit card.',
      sources: ['https://www.rosterelf.com/pricing'],
    },
    awards: {
      text: 'Yes, included in the base price.',
      sources: ['https://www.rosterelf.com/pricing'],
    },
    limits: {
      text: 'Roster warnings flag excessive hours, missed breaks and minimum rest period breaches before you publish. Its auto-scheduler says it will not suggest staff who would breach your configured rules.',
      sources: ['https://www.rosterelf.com/features/rostering-software'],
    },
    autoScheduling: {
      text: 'Yes, matching roles, skills and availability.',
      sources: ['https://www.rosterelf.com/features/rostering-software'],
    },
    swaps: {
      text: 'Yes.',
      sources: ['https://www.rosterelf.com/features/rostering-software'],
    },
    leave: {
      text: 'Yes, with approvals.',
      sources: ['https://www.rosterelf.com/pricing'],
    },
    mobile: {
      text: 'Yes, included in the base price.',
      sources: ['https://www.rosterelf.com/pricing'],
    },
    timeClock: {
      text: 'Yes, with GPS and photo clock-ins.',
      sources: ['https://www.rosterelf.com/pricing'],
    },
    payroll: {
      text: 'Xero and MYOB.',
      sources: ['https://www.rosterelf.com/integrations'],
    },
    hosting: {
      text: 'Australian-hosted.',
      sources: ['https://www.rosterelf.com/pricing'],
    },
    contract: {
      text: 'No lock-in contracts. Annual plans are not refundable.',
      sources: ['https://www.rosterelf.com/pricing'],
    },
  },
};

const EMPLOYMENT_HERO: ComparedProduct = {
  name: 'Employment Hero',
  isMinishift: false,
  vendorDomains: ['employmenthero.com'],
  cells: {
    price: {
      text: 'Rostering and time-and-attendance add-on: A$4 per employee per month, minimum A$40 a month, excluding GST. Whether it needs one of its HR plans is not stated.',
      sources: ['https://employmenthero.com/pricing/'],
    },
    freeOption: {
      text: 'A free trial is offered, requested through a demo form; length not stated.',
      sources: ['https://employmenthero.com/free-trial/'],
    },
    awards: {
      text: 'Yes, pre-built modern awards.',
      sources: ['https://employmenthero.com/pricing/'],
    },
    limits: {
      text: 'Rules for rest between shifts, work limits and certifications; each rule can warn, or block the shift from being saved. Its help pages say this rostering version is for recently joined customers.',
      sources: [
        'https://help.employmenthero.com/hc/en-au/articles/17426634814351-Manage-roster-rules-and-warnings',
        'https://help.employmenthero.com/hc/en-au/articles/17426635594127-Open-shifts-and-employee-features',
      ],
    },
    autoScheduling: {
      text: "Yes. Creates shifts from each employee's set work hours, for review before publishing.",
      sources: [
        'https://help.employmenthero.com/hc/en-au/articles/17426893467407-Using-auto-rostering',
      ],
    },
    swaps: {
      text: 'Yes. Shift bidding and swapping.',
      sources: ['https://employmenthero.com/pricing/'],
    },
    leave: {
      text: 'Yes.',
      sources: ['https://employmenthero.com/work/app/'],
    },
    mobile: {
      text: 'Yes, iOS and Android.',
      sources: ['https://employmenthero.com/work/app/'],
    },
    timeClock: {
      text: 'Yes.',
      sources: ['https://employmenthero.com/pricing/'],
    },
    payroll: {
      text: 'Its own payroll (formerly KeyPay), plus Xero, MYOB and Square connections.',
      sources: [
        'https://employmenthero.com/blog/keypay-becomes-employment-hero/',
        'https://employmenthero.com/integrations/xero/',
        'https://employmenthero.com/integrations/myob/',
        'https://employmenthero.com/integrations/square/',
      ],
    },
    hosting: {
      text: 'Australia, for HR and Australian payroll customers.',
      sources: ['https://trust.employmenthero.com/faq'],
    },
    contract: {
      text: 'Monthly terms that renew automatically; cancel at least 30 days before renewal. A minimum term applies if agreed.',
      sources: ['https://employmenthero.com/legals/terms-conditions/'],
    },
  },
};

const CONNECTEAM: ComparedProduct = {
  name: 'Connecteam',
  isMinishift: false,
  vendorDomains: ['connecteam.com'],
  cells: {
    price: {
      text: 'Prices in US dollars only. Its operations hub (time clock and roster) from US$29 a month billed yearly, or US$35 monthly, for the first 30 users, then a fee per extra user.',
      sources: ['https://au.connecteam.com/pricing/'],
    },
    freeOption: {
      text: 'Free plan for small businesses with fewer than 10 employees, a free limited plan for up to 30 users, and a 14-day free trial.',
      sources: ['https://au.connecteam.com/pricing/'],
    },
    awards: { text: NOT_STATED },
    limits: {
      text: 'Scheduling rules for weekly hours, daily shift caps and rest periods (Expert plan) warn managers when publishing, and can stop staff claiming shifts over a limit. Alerts before rostering overtime, and built-in breaks.',
      sources: [
        'https://help.connecteam.com/en/articles/12829136-starting-guide-to-scheduling-rules-and-shift-quotas',
        'https://au.connecteam.com/employee-rostering-app/',
      ],
    },
    autoScheduling: {
      text: 'Yes. Builds a roster with AI from a request; auto-assigning shifts is on its Expert plan.',
      sources: [
        'https://au.connecteam.com/',
        'https://au.connecteam.com/pricing/',
      ],
    },
    swaps: {
      text: 'Yes, with admin approval.',
      sources: ['https://au.connecteam.com/employee-rostering-app/'],
    },
    leave: {
      text: 'Yes. Leave balances are part of its separately priced HR hub.',
      sources: [
        'https://au.connecteam.com/employee-rostering-app/',
        'https://au.connecteam.com/pricing/',
      ],
    },
    mobile: {
      text: 'Yes, iOS and Android.',
      sources: ['https://au.connecteam.com/employee-time-clock-app/'],
    },
    timeClock: {
      text: 'Yes.',
      sources: ['https://au.connecteam.com/'],
    },
    payroll: {
      text: 'Xero and MYOB.',
      sources: [
        'https://help.connecteam.com/en/articles/9178893-what-payroll-integrations-does-connecteam-offer',
      ],
    },
    hosting: {
      text: 'Its security page lists data centres in Germany and the Netherlands; its developer docs mention Australian-hosted accounts.',
      sources: [
        'https://help.connecteam.com/en/articles/756476-security',
        'https://developer.connecteam.com/docs/australian-clients',
      ],
    },
    contract: {
      text: 'Monthly, cancel any time; annual plans renew automatically unless cancelled at least 60 days before they end.',
      sources: [
        'https://au.connecteam.com/pricing/',
        'https://connecteam.com/terms-conditions/',
      ],
    },
  },
};

export const COMPARED_PRODUCTS: readonly ComparedProduct[] = [
  MINISHIFT,
  DEPUTY,
  TANDA,
  ROSTERELF,
  EMPLOYMENT_HERO,
  CONNECTEAM,
];

export const MINISHIFT_FIT: readonly FitPoint[] = [
  {
    title: 'A roster that checks itself',
    detail:
      'Minishift builds the week within the daily, monthly and rest-between-shifts limits you set, and blocks any change that would break them, whether it comes from a manager, a swap or a bid.',
  },
  {
    title: 'Free while in early access',
    detail:
      "There's no billing set up, so there's nothing to pay and no card to enter. It is still being worked on, so features may change.",
  },
  {
    title: 'Rostering, not payroll',
    detail:
      'Minishift does not interpret modern awards, run a time clock, calculate pay or connect to payroll software. It is not a substitute for payroll or legal advice.',
  },
];

export const FIT_GUIDANCE: readonly FitGuidance[] = [
  {
    need: 'You need pay calculated under a modern award',
    detail:
      'Choose a product that interprets modern awards and connects to payroll. The award interpretation and payroll rows show which products say they do, with their pages.',
  },
  {
    need: 'Staff clock in and out',
    detail:
      'Minishift has no time clock or timesheets. The time clock row shows which products offer them.',
  },
  {
    need: 'Staff want a phone app and notifications',
    detail:
      'Minishift runs in a phone browser but has no app, and it does not notify staff when the roster changes. They see changes when they open it.',
  },
  {
    need: 'You need leave requests and balances',
    detail:
      'Minishift records availability, not leave. The leave row shows which products handle leave requests.',
  },
  {
    need: 'You need a published hosting location or a contract',
    detail:
      'Minishift has not published where product data is hosted, and as an early access build it offers no service commitment.',
  },
];
