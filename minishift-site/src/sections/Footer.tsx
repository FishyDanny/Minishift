import Container from '../components/Container';
import Button from '../components/Button';
import Logo from '../components/Logo';
import Sheet, { type SheetTone } from '../components/Sheet';
import { primaryAction } from '../config';

interface FooterProps {
  above?: SheetTone;
}

/** The back cover of the book. */
export default function Footer({ above = 'white' }: FooterProps) {
  const action = primaryAction();

  return (
    <Sheet
      as="footer"
      tone="ink"
      above={above}
      className="pb-24 pt-24 md:pb-10 sm:pt-28"
    >
      <Container>
        <div className="grid gap-10 border-b border-sheet/30 pb-14 lg:grid-cols-[1fr_auto] lg:items-end">
          <h2 className="printed max-w-4xl text-[clamp(3rem,8vw,6rem)] text-canary">
            Build the week. Let the solver say no when it should.
          </h2>
          <div data-action-anchor>
            <Button
              href={action.href}
              variant="inverse"
              label={action.ariaLabel}
              className="w-full lg:w-auto"
            >
              {action.label}
            </Button>
          </div>
        </div>

        <div className="grid gap-10 py-10 text-sm leading-6 text-sheet/80 md:grid-cols-3">
          <div>
            <h3 className="font-bold text-sheet">Privacy</h3>
            <p className="mt-2">
              This marketing site has no forms, accounts, cookies or local
              storage. It does not collect roster data. The host that serves
              these files may retain ordinary request logs.
            </p>
          </div>
          <div>
            <h3 className="font-bold text-sheet">Support</h3>
            <p className="mt-2">
              Minishift is run by one Australian founder. Support requests are
              read personally; there is no guaranteed response time or invented
              service level.
            </p>
          </div>
          <div>
            <h3 className="font-bold text-sheet">Current availability</h3>
            <p className="mt-2">{action.note}</p>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-sheet/30 pt-6 text-xs text-sheet/75 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Logo className="text-canary" />
            <p>
              &copy; {new Date().getFullYear()} Minishift. All rights reserved.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <a className="underline hover:text-white" href="/pricing/">
              Early access
            </a>
            <a className="underline hover:text-white" href="/privacy/">
              Privacy
            </a>
          </div>
        </div>
      </Container>
    </Sheet>
  );
}
