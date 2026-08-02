import Container from '../components/Container';

interface QA {
  question: string;
  answer: string;
}

const faqs: QA[] = [
  {
    question: 'What does the 14-day free trial include?',
    answer:
      'The full Small feature set: auto-scheduler with compliance enforcement, shift trading marketplace, shift bidding, availability management, roster templates, invite-code onboarding, and up to 25 staff. No card required — just sign up and start building rosters.',
  },
  {
    question: 'Can I upgrade or downgrade my plan?',
    answer:
      'Yes. You can upgrade from Small to Pro at any time through the Stripe self-serve portal. Downgrades from Pro to Small are also self-serve. Your data is preserved across plan changes.',
  },
  {
    question: 'Is there a staff limit?',
    answer:
      'Small plans support up to 25 active staff. Pro plans support up to 100. The trial mirrors the Small limit. If you need more, contact us — we are working on an Enterprise tier.',
  },
  {
    question: 'How does the auto-scheduler handle compliance?',
    answer:
      'Minishift uses Google OR-Tools to build rosters that respect Australian award conditions: minimum 10-hour rest between shifts, maximum 12-hour daily shifts, and maximum 152 hours per 28-day cycle. The compliance engine flags any roster that would breach these rules before you publish.',
  },
  {
    question: 'Do you handle Australian tax (GST)?',
    answer:
      'Minishift is currently below the AU$75k/yr GST registration threshold, so prices are quoted GST-exclusive. When GST registration becomes required, we will enable Stripe Tax and switch to tax-inclusive pricing — the advertised price will not change.',
  },
  {
    question: 'What is the Monitor add-on?',
    answer:
      'Monitor is a consent-gated activity tracking module for businesses with remote or hybrid staff. Employees opt in, and the desktop agent captures active-window titles and periodic screenshots during scheduled shifts. All data is employee-visible, exportable, and deletable. Monitor is planned for the Premium tier (~$129/mo) and is currently in development.',
  },
  {
    question: 'Can I cancel anytime?',
    answer:
      'Yes. There are no lock-in contracts. Cancel from the Stripe billing portal and your subscription ends at the end of the current billing period. Your data is retained for 30 days after cancellation so you can resume if you change your mind.',
  },
];

export default function FAQ() {
  return (
    <section id="faq" className="bg-gray-50 py-16 sm:py-24">
      <Container>
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            Frequently asked questions
          </h2>
        </div>
        <div className="mx-auto mt-12 max-w-3xl divide-y divide-gray-200">
          {faqs.map((faq) => (
            <details key={faq.question} className="group py-5">
              <summary className="flex cursor-pointer items-center justify-between text-left text-base font-semibold text-gray-900 group-open:text-brand-700">
                {faq.question}
                <span className="ml-6 flex h-6 w-6 flex-none items-center justify-center rounded-full bg-gray-100 group-open:bg-brand-100">
                  <svg
                    className="h-4 w-4 text-gray-500 group-open:hidden"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="2"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 4.5v15m7.5-7.5h-15"
                    />
                  </svg>
                  <svg
                    className="hidden h-4 w-4 text-brand-600 group-open:block"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="2"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 12h14"
                    />
                  </svg>
                </span>
              </summary>
              <p className="mt-3 text-sm leading-6 text-gray-600">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}
