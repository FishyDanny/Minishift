import Container from '../components/Container';

interface Feature {
  title: string;
  description: string;
}

const features: Feature[] = [
  {
    title: 'Auto-scheduler with compliance built in',
    description:
      'Powered by Google OR-Tools. Set your staff, their roles, and your award — Minishift builds a roster that respects 10-hour rest breaks, 12-hour daily caps, and 152-hour monthly limits automatically.',
  },
  {
    title: 'Shift trading marketplace',
    description:
      'Staff post shifts they want to swap, bid on open shifts, and trade directly in the app. Managers approve with one click. No more group-chat chaos.',
  },
  {
    title: 'Invite-code join flow',
    description:
      'Send an invite code to new staff. They sign up, join your company, and appear in the roster — no manual profile creation. RBAC ensures everyone sees only what they should.',
  },
  {
    title: 'Role-based access control',
    description:
      'Four roles — Employee, Team Leader, Manager, Admin — each with scoped permissions. Your casual staff see their shifts; your managers see the whole roster.',
  },
  {
    title: 'HR module (Pro plan)',
    description:
      'Versioned policies with acknowledgements, onboarding and offboarding pipelines, enriched employee profiles with documents and certifications, and a unified violation feed.',
  },
  {
    title: 'Monitor add-on (Premium, coming soon)',
    description:
      'Consent-gated activity tracking for remote staff. Screenshots, active-window logging, and blocklist flagging — all with employee transparency and right-of-erasure built in.',
  },
];

export default function Features() {
  return (
    <section id="features" className="bg-gray-50 py-16 sm:py-24">
      <Container>
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Everything you need to run a shift-based team
          </h2>
          <p className="mt-4 text-lg leading-8 text-gray-600">
            From auto-scheduling to HR, Minishift replaces the spreadsheet +
            group-chat stack with one tool.
          </p>
        </div>
        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200"
            >
              <h3 className="text-lg font-semibold text-gray-900">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-gray-600">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
