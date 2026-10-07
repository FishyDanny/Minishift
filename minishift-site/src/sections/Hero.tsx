import Container from '../components/Container';
import Button from '../components/Button';
import RosterCheck from '../components/RosterCheck';
import { primaryAction } from '../config';

export default function Hero() {
  const action = primaryAction();

  return (
    <section id="top" className="bg-ground">
      <Container>
        <div className="grid gap-12 py-12 sm:py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-14 lg:py-20">
          <div>
            <h1 className="max-w-[16ch] text-[clamp(2.125rem,1.55rem+1.7vw,2.875rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-ink sm:max-w-[20ch] lg:max-w-none">
              Stop risky rosters: 3 labour limits enforced automatically.
            </h1>
            <p className="mt-6 max-w-[34rem] text-[1.1875rem] leading-[1.6] text-ink-2">
              Minishift builds the week and refuses proposals that breach the
              documented 12-hour daily cap, 152-hour monthly cap or 10-hour rest
              requirement.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button href={action.href} label={action.ariaLabel}>
                {action.label}
              </Button>
              {action.href === '#product' ? null : (
                <Button href="#product" variant="outline">
                  See what is checked
                </Button>
              )}
            </div>
            <p className="mt-5 max-w-[32rem] text-sm leading-6 text-ink-3">
              {action.note}
            </p>
          </div>

          <RosterCheck />
        </div>
      </Container>
    </section>
  );
}
