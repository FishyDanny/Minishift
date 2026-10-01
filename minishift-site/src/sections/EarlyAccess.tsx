import Container from '../components/Container';
import Button from '../components/Button';
import { primaryAction } from '../config';
import {
  EARLY_ACCESS_INCLUDES,
  EARLY_ACCESS_POINTS,
  FEEDBACK_EMAIL,
} from '../content';

// Keeps the #pricing anchor so existing links still land here. There are no
// prices, tiers or plan names: Minishift is a free early access build.
export default function EarlyAccess() {
  const action = primaryAction();

  return (
    <section id="pricing" className="bg-ink py-20 text-paper sm:py-28">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-moss">
              Free early access
            </p>
            <h2 className="mt-5 font-display text-5xl leading-none tracking-tight sm:text-7xl">
              Minishift is a free early access build.
            </h2>
            <p className="mt-6 max-w-xl text-lg leading-8 text-paper/70">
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
          </div>

          <div className="border-t border-paper/25">
            <dl>
              {EARLY_ACCESS_POINTS.map((point) => (
                <div
                  key={point.title}
                  className="grid gap-2 border-b border-paper/25 py-6 sm:grid-cols-[12rem_1fr] sm:gap-6"
                >
                  <dt className="text-sm font-bold uppercase tracking-[0.14em] text-moss-light">
                    {point.title}
                  </dt>
                  <dd className="text-base leading-7 text-paper/80">
                    {point.detail}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="bg-cream p-6 text-ink sm:p-8">
              <h3 className="text-sm font-bold uppercase tracking-[0.18em]">
                Included now
              </h3>
              <ul className="mt-4 space-y-3 text-sm text-ink-soft">
                {EARLY_ACCESS_INCLUDES.map((feature) => (
                  <li key={feature} className="flex items-start gap-x-2">
                    <svg
                      className="mt-0.5 h-4 w-4 flex-none text-signal"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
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
              <p className="mt-6 border-t border-ink/20 pt-5 text-sm leading-6 text-ink-soft">
                Feedback is welcome:{' '}
                <a
                  className="font-semibold text-ink underline"
                  href={`mailto:${FEEDBACK_EMAIL}`}
                >
                  {FEEDBACK_EMAIL}
                </a>
              </p>
            </div>
          </div>
        </div>
        <p className="mt-10 text-sm leading-6 text-paper/60">
          The public registration screen is available now. The hosted product
          backend is still being prepared, so self-serve accounts are not yet
          production-ready.
        </p>
      </Container>
    </section>
  );
}
