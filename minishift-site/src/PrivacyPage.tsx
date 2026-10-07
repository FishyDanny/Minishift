import Button from './components/Button';
import MobileTrialAction from './components/MobileTrialAction';
import Section from './components/Section';
import SiteHeader from './components/SiteHeader';
import { availabilityNote, isBackendLive, primaryAction } from './config';
import Footer from './sections/Footer';

const privacySections = [
  {
    number: '01',
    title: 'Data this site receives',
    body: 'This marketing site has no form, account, cookies or local storage. It does not receive rosters, employee details, availability or billing information.',
  },
  {
    number: '02',
    title: 'Static hosting',
    body: 'A static hosting provider serves these files and may process ordinary request information such as IP address, browser details and requested pages in its infrastructure logs. The host is Cloudflare Pages. No analytics or tracking script runs on this site.',
  },
  {
    number: '03',
    title: 'The Minishift product is separate',
    body: 'Sign-up links open the separate Minishift product at minishift.campsitestudios.net, which has its own Privacy Policy and Terms. Nothing you type there passes through this site.',
  },
  {
    number: '04',
    title: 'No advertising profile',
    body: 'There is no advertising pixel, behavioural profile or data sale on this site. If privacy-first traffic measurement is enabled later, this page will be updated before that deployment.',
  },
] as const;

export default function PrivacyPage() {
  const action = primaryAction();

  return (
    <div className="min-h-screen overflow-x-hidden bg-ground text-ink">
      <SiteHeader />
      <main>
        <Section label="Privacy at Minishift">
          <h1 className="max-w-[24ch] text-[clamp(2.125rem,1.5rem+2vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.025em]">
            What this marketing site stores: almost nothing.
          </h1>
          <p className="mt-6 max-w-[40rem] text-[1.1875rem] leading-[1.65] text-ink-2">
            The site explains Minishift and points you to sign-up or to
            registering interest by email. It does not collect product or
            workforce data.
          </p>

          <ol className="m-0 mt-12 list-none border-t border-line-strong p-0">
            {privacySections.map((section) => (
              <li
                key={section.number}
                className="grid gap-x-8 gap-y-2 border-b border-line-strong py-6 sm:grid-cols-[2rem_minmax(0,1fr)_minmax(0,1.4fr)] sm:py-7"
              >
                <span className="tnum hidden pt-0.5 text-sm font-semibold text-ink-3 sm:block">
                  {section.number}
                </span>
                <h2 className="text-[1.1875rem] font-semibold leading-[1.3] tracking-[-0.01em]">
                  {section.title}
                </h2>
                <p className="m-0 text-base leading-7 text-ink-2">
                  {section.body}
                </p>
              </li>
            ))}
          </ol>

          <div className="mt-12 max-w-[40rem] rounded-[4px] border border-line-strong bg-panel p-6 sm:p-8">
            <h2 className="text-[1.375rem] font-semibold leading-[1.25] tracking-[-0.01em]">
              Current service availability
            </h2>
            <p className="mt-3 text-base leading-7 text-ink-2">
              {availabilityNote()}
              {isBackendLive()
                ? ''
                : ' If you email to register interest, your address is used only to tell you when accounts open.'}
            </p>
            <Button
              href={action.href}
              className="mt-6"
              label={action.ariaLabel}
            >
              {action.label}
            </Button>
          </div>
        </Section>
      </main>
      <Footer />
      <MobileTrialAction />
    </div>
  );
}
