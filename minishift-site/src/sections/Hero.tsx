import Container from '../components/Container';
import Button from '../components/Button';
import { isBackendLive, primaryAction } from '../config';

export default function Hero() {
  const action = primaryAction();

  return (
    <header className="relative bg-ink text-paper">
      <Container>
        <nav
          className="flex min-h-20 items-center justify-between border-b border-paper/20"
          aria-label="Primary navigation"
        >
          <a
            href="/"
            className="flex items-center gap-3 font-bold tracking-tight text-paper no-underline"
            aria-label="Minishift home"
          >
            <span className="grid h-9 w-9 place-items-center border border-paper/60 font-display text-xl">
              M
            </span>
            <span className="text-lg">Minishift</span>
          </a>
          <div className="hidden items-center gap-8 text-sm font-semibold md:flex">
            <a className="text-paper/80 hover:text-paper" href="#product">
              Product
            </a>
            <a className="text-paper/80 hover:text-paper" href="/pricing/">
              Early access
            </a>
            <a className="text-paper/80 hover:text-paper" href="#faq">
              Questions
            </a>
            <a className="text-paper/80 hover:text-paper" href="/privacy/">
              Privacy
            </a>
            <Button
              href={action.href}
              className="min-h-10 px-4 py-2"
              label={action.ariaLabel}
            >
              {isBackendLive() ? 'Start free' : 'Get in touch'}
            </Button>
          </div>
        </nav>

        <div
          id="top"
          className="grid gap-14 py-16 sm:py-20 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:gap-20 lg:py-24"
        >
          <div>
            <p className="mb-6 inline-flex border border-moss/70 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-moss-light">
              Australian shift-work teams
            </p>
            <h1 className="max-w-3xl font-display text-[clamp(3.2rem,8vw,6.8rem)] leading-[0.88] tracking-[-0.045em] text-paper">
              Stop risky rosters: 3 labour limits enforced automatically.
            </h1>
            <p className="mt-8 max-w-2xl text-lg leading-8 text-paper/75 sm:text-xl">
              Minishift builds the week and refuses proposals that breach the
              documented 12-hour daily cap, 152-hour monthly cap or 10-hour rest
              requirement.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button href={action.href} label={action.ariaLabel}>
                {action.label}
              </Button>
              {action.href === '#product' ? null : (
                <Button href="#product" variant="outline">
                  See what is checked
                </Button>
              )}
            </div>
            <p className="mt-4 max-w-xl text-sm leading-6 text-paper/60">
              {action.note}
            </p>
          </div>

          <div
            className="relative border border-paper/25 bg-cream p-5 text-ink shadow-[14px_14px_0_#adc2ab] sm:p-7"
            aria-label="Example of the Minishift solver checking a roster"
          >
            <div className="flex items-center justify-between border-b border-ink/20 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-soft">
                  Solver check
                </p>
                <p className="mt-1 font-display text-2xl">Candidate roster</p>
              </div>
              <span className="border border-signal px-2 py-1 text-xs font-bold uppercase tracking-wider text-signal">
                Refused
              </span>
            </div>
            <div className="space-y-3 py-5 text-sm">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span>Daily hours</span>
                <strong>Within 12h</strong>
              </div>
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span>Monthly hours</span>
                <strong>Within 152h</strong>
              </div>
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span>Rest between days</span>
                <strong className="text-signal">Under 10h</strong>
              </div>
            </div>
            <div className="bg-ink p-4 text-paper">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-moss">
                Result
              </p>
              <p className="mt-2 font-display text-xl leading-snug">
                This roster is not proposed. Adjust the next shift and run it
                again.
              </p>
            </div>
            <p className="mt-4 text-xs leading-5 text-ink-soft">
              Illustration of the documented solver limits, not legal or award
              interpretation.
            </p>
          </div>
        </div>
      </Container>
    </header>
  );
}
