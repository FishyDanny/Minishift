export interface ComplianceLimit {
  value: string;
  label: string;
  detail: string;
}

export interface PricingTier {
  name: 'Trial' | 'Small' | 'Pro';
  monthlyPrice: number | null;
  priceLabel: string;
  period: string;
  staffCap: number | null;
  description: string;
  features: readonly string[];
  callToAction: string;
  recommended?: boolean;
}

export interface ProductFeature {
  number: string;
  title: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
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

export const PRICING_TIERS: readonly PricingTier[] = [
  {
    name: 'Trial',
    monthlyPrice: null,
    priceLabel: 'Free',
    period: 'for 14 days',
    staffCap: null,
    description: 'Try the complete rostering feature set without a card.',
    features: [
      'Auto-scheduler and compliance limits',
      'Availability, shift swaps and bidding',
      'Roster templates and invite-code onboarding',
      'Complete Small feature set during the trial',
    ],
    callToAction: 'Start the 14-day trial',
  },
  {
    name: 'Small',
    monthlyPrice: 29,
    priceLabel: 'A$29',
    period: 'per company / month',
    staffCap: 25,
    description: 'For cafés, clinics and boutiques with up to 25 staff.',
    features: [
      'Complete rostering feature set',
      'Compliance limits in the solver',
      '1, 3, 7 and 30-day calendar views',
      'Self-serve billing portal',
    ],
    callToAction: 'Try Small free',
    recommended: true,
  },
  {
    name: 'Pro',
    monthlyPrice: 69,
    priceLabel: 'A$69',
    period: 'per company / month',
    staffCap: 100,
    description: 'For larger shift teams that also need HR and reporting.',
    features: [
      'Everything in Small',
      'Policies and acknowledgements',
      'Onboarding and offboarding workflows',
      'Employee profiles, screenings and reporting',
    ],
    callToAction: 'Try Pro free',
  },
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
    title: 'Pro keeps the people paperwork beside the roster',
    description:
      'Policies, acknowledgements, onboarding, offboarding, employee profiles and reporting are included in the verified Pro offer.',
  },
];

export const FAQS: readonly FaqItem[] = [
  {
    question: 'What happens after the 14-day trial?',
    answer:
      'The trial does not ask for a card. When it ends, rostering actions pause and the company admin can sign in to choose Small or Pro through the billing screen.',
  },
  {
    question: 'Does Minishift interpret every modern award?',
    answer:
      'No. Minishift enforces the documented 12-hour daily cap, 152-hour monthly cap and 10-hour rest requirement in its solver. It does not replace award interpretation, payroll advice or legal advice; confirm the conditions that apply to your workplace.',
  },
  {
    question: 'Can I change plan later?',
    answer:
      'Yes, both ways, and without emailing anyone. Small to Pro and Pro back to Small are self-serve through the Stripe billing portal, and your rosters and staff records are preserved across the change.',
  },
  {
    question: 'Does Minishift do payroll, time clocks or award interpretation?',
    answer:
      'No. Minishift builds the roster and enforces the hour and rest limits you configure. It does not calculate pay, run a time clock or interpret modern awards, and it is not presented as a substitute for payroll or legal advice.',
  },
  {
    question: 'Can staff swap shifts themselves?',
    answer:
      'Staff can offer shifts for trade and bid on open shifts in the app. Managers keep approval control before the roster changes.',
  },
  {
    question: 'What if I have more than 25 staff?',
    answer:
      'Small supports up to 25 active staff. Pro supports up to 100 and adds HR workflows and reporting. Minishift is not presented as an enterprise product for teams above that cap.',
  },
  {
    question: 'Is product data hosted in Australia?',
    answer:
      'Minishift has not published a production hosting region because the public backend is not yet deployed. The marketing site stores no account or roster data. The production data location will be stated before hosted accounts open.',
  },
];
