import Container from '../components/Container';
import Button from '../components/Button';
import Field, { type FieldTone } from '../components/Field';
import { availabilityNote, primaryAction } from '../config';
import {
  EARLY_ACCESS_INCLUDES,
  EARLY_ACCESS_POINTS,
  FEEDBACK_EMAIL,
} from '../content';

interface EarlyAccessProps {
  tone?: FieldTone;
}

// Keeps the #pricing anchor so existing links still land here. There are no
// prices, tiers or plan names: Minishift is a free early access build.
export default function EarlyAccess({ tone = 'afternoon' }: EarlyAccessProps) {
  const action = primaryAction();

  return (
    <Field id="pricing" tone={tone} className="py-24 sm:py-28">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
          <div>
            <h2 className="t-section">
              Minishift is a free early access build.
            </h2>
            <p className="t-lede mt-6 max-w-xl">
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
            <p className="mt-6 max-w-md text-base leading-6 text-ink-soft">
              {availabilityNote()}
            </p>
          </div>

          <div>
            <dl className="border-t-2 border-ink">
              {EARLY_ACCESS_POINTS.map((point) => (
                <div
                  key={point.title}
                  className="grid gap-1.5 border-b-2 border-ink py-5 sm:grid-cols-[11rem_1fr] sm:gap-6"
                >
                  <dt className="t-label pt-1">{point.title}</dt>
                  <dd className="text-base leading-7">{point.detail}</dd>
                </div>
              ))}
            </dl>
            <div className="border-b-2 border-ink py-6">
              <h3 className="t-label">Included now</h3>
              <ul className="mt-4 space-y-3">
                {EARLY_ACCESS_INCLUDES.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-3 text-base leading-6"
                  >
                    <span className="lit mt-0.5 grid h-6 w-6 flex-none place-items-center">
                      <svg
                        className="h-3.5 w-3.5"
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
            <p className="pt-5 text-base leading-6">
              Feedback is welcome:{' '}
              <a
                className="font-bold underline"
                href={`mailto:${FEEDBACK_EMAIL}`}
              >
                {FEEDBACK_EMAIL}
              </a>
            </p>
          </div>
        </div>
      </Container>
    </Field>
  );
}
