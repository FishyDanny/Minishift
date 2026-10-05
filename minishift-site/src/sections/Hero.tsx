import Container from '../components/Container';
import Button from '../components/Button';
import DayStrip from '../components/DayStrip';
import RosterCheck from '../components/RosterCheck';
import SiteNav from '../components/SiteNav';
import { primaryAction } from '../config';

export default function Hero() {
  const action = primaryAction();

  return (
    <header className="field field-dawn">
      <DayStrip />
      <Container>
        <SiteNav home />

        <div id="top" className="pb-8 pt-7 sm:pt-9 lg:pb-9">
          <h1 className="t-display max-w-[16ch] sm:max-w-none">
            Stop risky rosters: 3 labour limits enforced automatically.
          </h1>

          <div className="mt-6 grid gap-7 sm:mt-7 lg:grid-cols-[minmax(0,35rem)_minmax(0,1fr)] lg:items-start lg:gap-16">
            <div>
              <p className="t-lede max-w-[34rem]">
                Minishift builds the week and refuses proposals that breach the
                documented 12-hour daily cap, 152-hour monthly cap or 10-hour
                rest requirement.
              </p>
              <p className="lit mt-6 inline-flex flex-wrap items-baseline gap-x-2 px-3.5 py-2 text-base">
                <span className="t-label">Made for</span>
                <span className="font-bold">
                  Australian{' '}
                  <span className="whitespace-nowrap">shift-work</span> teams
                </span>
              </p>
            </div>
            <div className="lg:justify-self-end">
              <div
                data-action-anchor
                className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:flex-nowrap"
              >
                <Button href={action.href} label={action.ariaLabel}>
                  {action.label}
                </Button>
                {action.href === '#product' ? null : (
                  <Button href="#product" variant="secondary">
                    See what is checked
                  </Button>
                )}
              </div>
              <p className="mt-4 max-w-[34rem] text-base leading-6 text-ink-soft">
                {action.note}
              </p>
            </div>
          </div>
        </div>
      </Container>

      <RosterCheck />
      <div className="h-6 sm:h-10" />
    </header>
  );
}
