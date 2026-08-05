import Container from '../components/Container';
import Button from '../components/Button';

const APP_URL = import.meta.env.VITE_APP_URL || 'http://localhost:3000';

interface Tier {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  cta: string;
  ctaVariant: 'primary' | 'secondary' | 'outline';
  highlighted?: boolean;
}

const tiers: Tier[] = [
  {
    name: 'Trial',
    price: 'Free',
    period: '14 days',
    description: 'Full Small feature set. No card required.',
    features: [
      'Auto-scheduler with compliance',
      'Shift trading marketplace',
      'Shift bidding',
      'Availability + repeat patterns',
      'Roster templates',
      'Invite-code onboarding',
      'Up to 25 staff',
    ],
    cta: 'Start free trial',
    ctaVariant: 'outline',
  },
  {
    name: 'Small',
    price: '$29',
    period: '/mo',
    description: 'For cafés, clinics, and boutiques with up to 25 staff.',
    features: [
      'Everything in Trial',
      'Stripe self-serve portal',
      'Calendar views (1/3/7/30 day)',
      'Compliance engine',
      'Up to 25 staff',
    ],
    cta: 'Start with Small',
    ctaVariant: 'secondary',
    highlighted: true,
  },
  {
    name: 'Pro',
    price: '$69',
    period: '/mo',
    description:
      'For restaurants, gyms, and multi-role retail with up to 100 staff.',
    features: [
      'Everything in Small',
      'HR — policies + acknowledgements',
      'HR — onboarding/offboarding',
      'HR — enriched profiles + screenings',
      'Reporting dashboard',
      'Up to 100 staff',
      'Priority support',
    ],
    cta: 'Go Pro',
    ctaVariant: 'primary',
  },
  {
    name: 'Premium',
    price: '~$129',
    period: '/mo',
    description: 'Pro + Monitor add-on for remote staff visibility. Coming M4.',
    features: [
      'Everything in Pro',
      'Monitor — consented agent',
      'Monitor — blocklist + flagging',
      'Monitor — activity dashboard',
      'Employee transparency + export',
      'Coming soon',
    ],
    cta: 'Join waitlist',
    ctaVariant: 'outline',
  },
];

export default function Pricing() {
  return (
    <section id="pricing" className="py-16 sm:py-24">
      <Container>
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Simple, transparent pricing
          </h2>
          <p className="mt-4 text-lg leading-8 text-gray-600">
            All prices in AUD, billed monthly per company. Start with a 14-day
            free trial — no card, no commitment.
          </p>
        </div>
        <div className="mt-16 grid gap-8 lg:grid-cols-4 sm:grid-cols-2">
          {tiers.map((tier) => (
            <div
              key={tier.name}
              className={`flex flex-col rounded-2xl p-6 ring-1 ${
                tier.highlighted
                  ? 'ring-2 ring-brand-600 shadow-lg scale-[1.02]'
                  : 'ring-gray-200 shadow-sm'
              }`}
            >
              <h3 className="text-lg font-semibold text-gray-900">
                {tier.name}
              </h3>
              <div className="mt-4 flex items-baseline gap-x-1">
                <span className="text-4xl font-bold tracking-tight text-gray-900">
                  {tier.price}
                </span>
                <span className="text-sm text-gray-500">{tier.period}</span>
              </div>
              <p className="mt-2 text-sm text-gray-600">{tier.description}</p>
              <ul className="mt-6 flex-1 space-y-2 text-sm text-gray-600">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-x-2">
                    <svg
                      className="mt-0.5 h-4 w-4 flex-none text-brand-600"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                        clipRule="evenodd"
                      />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <Button
                  href={`${APP_URL}/register`}
                  variant={tier.ctaVariant}
                  className="w-full"
                >
                  {tier.cta}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
