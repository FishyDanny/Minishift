import Container from '../components/Container';
import Button from '../components/Button';
import { isBackendLive, primaryAction } from '../config';
import { PRICING_TIERS } from '../content';

export default function Pricing() {
  return (
    <section id="pricing" className="bg-ink py-20 text-paper sm:py-28">
      <Container>
        <div className="grid gap-8 md:grid-cols-[1fr_0.8fr] md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-moss">
              Verified offer
            </p>
            <h2 className="mt-5 font-display text-5xl leading-none tracking-tight sm:text-7xl">
              Three choices. No hidden fourth tier.
            </h2>
          </div>
          <p className="max-w-xl text-lg leading-8 text-paper/70 md:justify-self-end">
            AUD per company, billed monthly. GST is not applicable. The trial
            lasts 14 days and does not require a card.
          </p>
        </div>
        <div className="mt-14 grid gap-px bg-paper/25 lg:grid-cols-3">
          {PRICING_TIERS.map((tier) => (
            <article
              key={tier.name}
              className={`relative flex min-h-[34rem] flex-col p-7 sm:p-9 ${tier.recommended ? 'bg-moss-light text-ink' : 'bg-cream text-ink'}`}
            >
              {tier.recommended ? (
                <span className="absolute right-0 top-0 bg-signal px-3 py-2 text-xs font-bold uppercase tracking-wider text-white">
                  First fit
                </span>
              ) : null}
              <h3 className="text-sm font-bold uppercase tracking-[0.18em]">
                {tier.name}
              </h3>
              <div className="mt-4 flex items-baseline gap-x-1">
                <span className="font-display text-6xl tracking-tight">
                  {tier.priceLabel}
                </span>
              </div>
              <span className="mt-1 text-xs font-bold uppercase tracking-wider text-ink-soft">
                {tier.period}
              </span>
              <p className="mt-6 border-t border-ink/20 pt-5 text-sm leading-6 text-ink-soft">
                {tier.description}
              </p>
              <ul className="mt-6 flex-1 space-y-3 text-sm text-ink-soft">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-x-2">
                    <svg
                      className="mt-0.5 h-4 w-4 flex-none text-signal"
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
              <div className="mt-8 border-t border-ink/20 pt-6">
                <Button
                  href={primaryAction().href}
                  variant={tier.recommended ? 'primary' : 'secondary'}
                  className="w-full"
                  label={
                    isBackendLive()
                      ? `${tier.callToAction} in the Minishift product app`
                      : primaryAction().ariaLabel
                  }
                >
                  {isBackendLive() ? tier.callToAction : primaryAction().label}
                </Button>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-6 text-sm leading-6 text-paper/60">
          The public registration screen is available now. The hosted product
          backend is still being prepared, so self-serve accounts are not yet
          production-ready.
        </p>
      </Container>
    </section>
  );
}
