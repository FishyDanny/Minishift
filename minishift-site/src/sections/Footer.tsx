import Container from '../components/Container';
import Button from '../components/Button';
import DayStrip from '../components/DayStrip';
import Logo from '../components/Logo';
import Field from '../components/Field';
import { primaryAction } from '../config';

/** The night: where the day ends and the rest begins. */
export default function Footer() {
  const action = primaryAction();

  return (
    <Field as="footer" tone="night" className="pb-24 md:pb-10">
      <DayStrip />
      <Container>
        <div className="grid gap-10 border-b-2 border-lit/30 pb-14 pt-24 lg:grid-cols-[1fr_auto] lg:items-end lg:pt-28">
          <h2 className="t-section max-w-4xl !text-[clamp(2.6rem,6.4vw,5rem)] text-dawn">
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

        <div className="grid gap-10 py-10 text-base leading-7 text-lit/85 md:grid-cols-3">
          <div>
            <h3 className="t-label text-lit">Privacy</h3>
            <p className="mt-2">
              This marketing site has no forms, accounts, cookies or local
              storage. It does not collect roster data. The host that serves
              these files may retain ordinary request logs.
            </p>
          </div>
          <div>
            <h3 className="t-label text-lit">Support</h3>
            <p className="mt-2">
              Minishift is run by one Australian founder. Support requests are
              read personally; there is no guaranteed response time or invented
              service level.
            </p>
          </div>
          <div>
            <h3 className="t-label text-lit">Current availability</h3>
            <p className="mt-2">{action.note}</p>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t-2 border-lit/30 pt-6 text-sm text-lit/80 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Logo />
            <p>
              &copy; {new Date().getFullYear()} Minishift. All rights reserved.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-base">
            <a className="underline hover:text-dawn" href="/pricing/">
              Early access
            </a>
            <a className="underline hover:text-dawn" href="/privacy/">
              Privacy
            </a>
          </div>
        </div>
      </Container>
    </Field>
  );
}
