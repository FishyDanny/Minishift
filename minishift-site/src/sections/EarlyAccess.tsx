import Button from '../components/Button';
import Section from '../components/Section';
import { availabilityNote, primaryAction } from '../config';
import {
  EARLY_ACCESS_INCLUDES,
  EARLY_ACCESS_POINTS,
  FEEDBACK_EMAIL,
} from '../content';

function Tick() {
  return (
    <svg
      className="mt-[0.3rem] h-4 w-4 flex-none text-accent"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 8.5l3.2 3.2L13 4.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface EarlyAccessProps {
  /**
   * False on the early access page, whose own opening already carries the
   * same button and availability note directly above this section.
   */
  showAction?: boolean;
}

// Keeps the #pricing anchor so existing links still land here. There are no
// prices, tiers or plan names: Minishift is a free early access build.
export default function EarlyAccess({ showAction = true }: EarlyAccessProps) {
  const action = primaryAction();

  return (
    <Section id="pricing" label="Free early access">
      <h2 className="max-w-[24ch] text-headline font-semibold">
        Minishift is a free early access build.
      </h2>
      <p className="mt-6 max-w-[40rem] text-lead text-ink-2">
        There&rsquo;s no billing set up, so there&rsquo;s nothing to pay and no
        card to enter.
      </p>
      {showAction ? (
        <Button href={action.href} className="mt-8" label={action.ariaLabel}>
          {action.label}
        </Button>
      ) : null}

      <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-12">
        <dl className="m-0 border-t border-line-strong">
          {EARLY_ACCESS_POINTS.map((point) => (
            <div
              key={point.title}
              className="border-b border-line py-5 sm:grid sm:grid-cols-[10.5rem_minmax(0,1fr)] sm:gap-6 lg:block"
            >
              <dt className="text-base font-semibold">{point.title}</dt>
              <dd className="m-0 mt-1 text-base leading-7 text-ink-2 sm:mt-0 lg:mt-1">
                {point.detail}
              </dd>
            </div>
          ))}
        </dl>

        <div className="self-start rounded-[4px] border border-line-strong bg-panel p-6">
          <h3 className="text-base font-semibold">Included now</h3>
          <ul className="m-0 mt-4 list-none space-y-3 p-0 text-base leading-7 text-ink-2">
            {EARLY_ACCESS_INCLUDES.map((feature) => (
              <li key={feature} className="flex items-start gap-x-3">
                <Tick />
                {feature}
              </li>
            ))}
          </ul>
          <p className="mb-0 mt-6 border-t border-line pt-5 text-sm leading-6 text-ink-2">
            Feedback is welcome:{' '}
            <a
              className="break-words font-medium text-accent underline hover:text-accent-strong"
              href={`mailto:${FEEDBACK_EMAIL}`}
            >
              {FEEDBACK_EMAIL}
            </a>
          </p>
        </div>
      </div>

      {showAction ? (
        <p className="mt-10 max-w-[32rem] text-sm leading-6 text-ink-3">
          {availabilityNote()}
        </p>
      ) : null}
    </Section>
  );
}
