import Container from '../components/Container';
import Button from '../components/Button';
import { primaryAction } from '../config';
import { feedbackHref, feedbackPage } from '../feedback';

export default function Footer() {
  const action = primaryAction();

  return (
    <footer className="on-deep bg-deep pb-24 pt-14 text-deep-text sm:pt-20 md:pb-10">
      <Container>
        <div className="grid gap-x-8 gap-y-5 border-b border-deep-line pb-12 md:grid-cols-[9rem_minmax(0,1fr)] lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-x-10">
          <p className="m-0 text-sm font-semibold leading-snug text-deep-muted max-md:sr-only md:pt-[0.7rem]">
            Make the roster check itself
          </p>
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
            <h2 className="max-w-[22ch] text-headline font-semibold text-white">
              Build the week. Let the solver say no when it should.
            </h2>
            <Button
              href={action.href}
              variant="inverse"
              className="self-start lg:flex-none"
              label={action.ariaLabel}
            >
              {action.label}
            </Button>
          </div>
        </div>

        <div className="grid gap-8 py-10 text-sm leading-6 text-deep-muted md:grid-cols-3 md:gap-10">
          <div>
            <h3 className="text-base font-semibold text-white">Privacy</h3>
            <p className="mt-2">
              This marketing site has no forms, accounts, cookies or local
              storage. It does not collect roster data. The host that serves
              these files may retain ordinary request logs. The Feedback link
              opens a separate form on hub.campsitestudios.net: see the privacy
              page.
            </p>
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">Support</h3>
            <p className="mt-2">
              Minishift is run by one Australian founder. Support requests are
              read personally; there is no guaranteed response time or invented
              service level.
            </p>
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">
              Current availability
            </h3>
            <p className="mt-2">{action.note}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-deep-line pt-6 text-sm text-deep-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="m-0">
            &copy; {new Date().getFullYear()} Minishift. All rights reserved.
          </p>
          <div className="flex flex-wrap gap-x-6">
            <a
              className="inline-flex min-h-11 items-center text-deep-text hover:text-white"
              href="/pricing/"
            >
              Early access
            </a>
            <a
              className="inline-flex min-h-11 items-center text-deep-text hover:text-white"
              href="/privacy/"
            >
              Privacy
            </a>
            <a
              className="inline-flex min-h-11 items-center text-deep-text hover:text-white"
              href={feedbackHref(feedbackPage(window.location.pathname))}
              rel="noreferrer"
            >
              Feedback
            </a>
          </div>
        </div>
      </Container>
    </footer>
  );
}
