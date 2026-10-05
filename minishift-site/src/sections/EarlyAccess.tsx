import Container from '../components/Container';
import Button from '../components/Button';
import Sheet, { type SheetTone } from '../components/Sheet';
import { availabilityNote, primaryAction } from '../config';
import {
  EARLY_ACCESS_INCLUDES,
  EARLY_ACCESS_POINTS,
  FEEDBACK_EMAIL,
} from '../content';

interface EarlyAccessProps {
  tone?: SheetTone;
  above?: SheetTone;
}

// Keeps the #pricing anchor so existing links still land here. There are no
// prices, tiers or plan names: Minishift is a free early access build.
export default function EarlyAccess({
  tone = 'canary',
  above = 'rose',
}: EarlyAccessProps) {
  const action = primaryAction();

  return (
    <Sheet id="pricing" tone={tone} above={above} className="py-24 sm:py-28">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
          <div>
            <h2 className="printed text-[clamp(3rem,7vw,5.5rem)]">
              Minishift is a free early access build.
            </h2>
            <p className="mt-6 max-w-xl text-lg leading-8">
              There&rsquo;s no billing set up, so there&rsquo;s nothing to pay
              and no card to enter.
            </p>
            <Button
              href={action.href}
              className="mt-8"
              label={action.ariaLabel}
            >
              {action.label}
            </Button>
            <p className="mt-6 max-w-md text-sm leading-6 text-ink-soft">
              {availabilityNote()}
            </p>
          </div>

          <div className="docket-stack">
            <div className="docket">
              <dl>
                {EARLY_ACCESS_POINTS.map((point) => (
                  <div
                    key={point.title}
                    className="grid gap-1.5 border-b border-ink px-5 py-5 sm:grid-cols-[11rem_1fr] sm:gap-6 sm:px-6"
                  >
                    <dt className="text-sm font-bold uppercase tracking-[0.07em]">
                      {point.title}
                    </dt>
                    <dd className="text-base leading-7 text-ink-soft">
                      {point.detail}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="px-5 py-6 sm:px-6">
                <h3 className="text-sm font-bold uppercase tracking-[0.07em]">
                  Included now
                </h3>
                <ul className="mt-4 space-y-3">
                  {EARLY_ACCESS_INCLUDES.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-3 text-base leading-6"
                    >
                      <span className="mt-0.5 grid h-5 w-5 flex-none place-items-center border-[1.5px] border-ink bg-white">
                        <svg
                          className="h-3.5 w-3.5 text-carbon"
                          viewBox="0 0 18 18"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          aria-hidden="true"
                        >
                          <path
                            d="M2.5 9.5l4.2 4.2L15.5 4.5"
                            strokeLinecap="square"
                          />
                        </svg>
                      </span>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
              <p className="border-t border-ink px-5 py-4 text-sm leading-6 text-ink-soft sm:px-6">
                Feedback is welcome:{' '}
                <a
                  className="entry text-[0.95rem] underline"
                  href={`mailto:${FEEDBACK_EMAIL}`}
                >
                  {FEEDBACK_EMAIL}
                </a>
              </p>
            </div>
          </div>
        </div>
      </Container>
    </Sheet>
  );
}
