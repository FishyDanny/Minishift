import Container from '../components/Container';
import Button from '../components/Button';
import RosterCheck from '../components/RosterCheck';
import SiteNav from '../components/SiteNav';
import { primaryAction } from '../config';

export default function Hero() {
  const action = primaryAction();

  return (
    <header className="sheet sheet-canary">
      <Container>
        <SiteNav home />

        <div id="top" className="pb-14 pt-8 sm:pt-10 lg:pb-16">
          <h1 className="printed text-[clamp(3.25rem,9.4vw,6rem)] tracking-[0.002em]">
            Stop risky rosters: 3 labour limits enforced automatically.
          </h1>

          <div className="docket-stack mt-7 sm:mt-8">
            <div className="docket grid lg:grid-cols-[minmax(0,1fr)_21.5rem]">
              <div className="stub order-1 flex flex-col gap-6 p-5 sm:p-6 lg:order-2">
                <p className="text-base leading-relaxed text-ink">
                  Minishift builds the week and refuses proposals that breach
                  the documented 12-hour daily cap, 152-hour monthly cap or
                  10-hour rest requirement.
                </p>
                <div>
                  <div data-action-anchor className="flex flex-col gap-3">
                    <Button
                      href={action.href}
                      label={action.ariaLabel}
                      className="w-full"
                    >
                      {action.label}
                    </Button>
                    {action.href === '#product' ? null : (
                      <Button
                        href="#product"
                        variant="secondary"
                        className="w-full"
                      >
                        See what is checked
                      </Button>
                    )}
                  </div>
                  <p className="mt-4 text-sm leading-6 text-ink-soft">
                    {action.note}
                  </p>
                </div>
                <div className="field border border-ink lg:mt-auto">
                  <span className="field-label">Made for</span>
                  <p className="entry text-lg leading-tight">
                    Australian{' '}
                    <span className="whitespace-nowrap">shift-work</span> teams
                  </p>
                </div>
              </div>
              <div className="order-2 min-w-0 lg:order-1">
                <RosterCheck />
              </div>
            </div>
          </div>
        </div>
      </Container>
    </header>
  );
}
