import Container from '../components/Container';
import Button from '../components/Button';
import { primaryAction } from '../config';

export default function Footer() {
  const action = primaryAction();

  return (
    <footer className="bg-signal pb-24 pt-16 text-white md:pb-10 sm:pt-20">
      <Container>
        <div className="grid gap-10 border-b border-white/30 pb-14 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">
              Make the roster check itself
            </p>
            <h2 className="mt-5 max-w-4xl font-display text-5xl leading-[0.95] tracking-tight sm:text-7xl">
              Build the week. Let the solver say no when it should.
            </h2>
          </div>
          <Button
            href={action.href}
            variant="outline"
            className="border-white text-white hover:border-paper"
            label={action.ariaLabel}
          >
            {action.label}
          </Button>
        </div>

        <div className="grid gap-10 py-10 text-sm leading-6 text-white/75 md:grid-cols-3">
          <div>
            <h3 className="font-bold text-white">Privacy</h3>
            <p className="mt-2">
              This marketing site has no forms, accounts, cookies or local
              storage. It does not collect roster data. The host that serves
              these files may retain ordinary request logs.
            </p>
          </div>
          <div>
            <h3 className="font-bold text-white">Support</h3>
            <p className="mt-2">
              Minishift is run by one Australian founder. Support requests are
              read personally; there is no guaranteed response time or invented
              service level.
            </p>
          </div>
          <div>
            <h3 className="font-bold text-white">Current availability</h3>
            <p className="mt-2">
              {action.note} The production data region will be published before
              hosted accounts open.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/30 pt-6 text-xs text-white/65 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {new Date().getFullYear()} Minishift. All rights reserved.
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <a className="underline hover:text-white" href="/pricing/">
              Early access
            </a>
            <a className="underline hover:text-white" href="/privacy/">
              Privacy
            </a>
          </div>
        </div>
      </Container>
    </footer>
  );
}
