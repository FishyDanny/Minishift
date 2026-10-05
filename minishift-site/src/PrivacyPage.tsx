import Button from './components/Button';
import Container from './components/Container';
import MobileTrialAction from './components/MobileTrialAction';
import Sheet from './components/Sheet';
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
  return (
    <div className="min-h-screen overflow-x-hidden bg-sheet text-ink">
      <SiteHeader current="privacy" />
      <main>
        <Sheet tone="canary" className="pb-16 pt-12 sm:pb-24 sm:pt-16">
          <Container>
            <h1 className="printed max-w-5xl text-[clamp(3.25rem,9vw,6rem)]">
              What this marketing site stores: almost nothing.
            </h1>
            <p className="mt-8 max-w-2xl text-lg leading-8">
              The site explains Minishift and points you to sign-up or to
              registering interest by email. It does not collect product or
              workforce data.
            </p>
          </Container>
        </Sheet>
        <Sheet
          tone="white"
          above="canary"
          className="pb-20 pt-20 sm:pb-28 sm:pt-24"
        >
          <Container>
            <ul className="border-t-2 border-ink">
              {privacySections.map((section) => (
                <li
                  key={section.number}
                  className="grid gap-3 border-b border-ink py-7 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:gap-12 sm:py-9"
                >
                  <h2 className="printed text-[clamp(1.9rem,3.2vw,2.5rem)]">
                    {section.title}
                  </h2>
                  <p className="max-w-2xl text-base leading-7 text-ink-soft">
                    {section.body}
                  </p>
                </li>
              ))}
            </ul>
            <div className="mt-14 max-w-3xl border border-ink bg-rose p-6 sm:p-8">
              <h2 className="printed text-[2.25rem] sm:text-[2.75rem]">
                Current service availability
              </h2>
              <p className="mt-3 max-w-2xl leading-7">
                {availabilityNote()}
                {isBackendLive()
                  ? ''
                  : ' If you email to register interest, your address is used only to tell you when accounts open.'}
              </p>
              <Button
                href={primaryAction().href}
                className="mt-6"
                label={primaryAction().ariaLabel}
              >
                {primaryAction().label}
              </Button>
            </div>
          </Container>
        </Sheet>
      </main>
      <Footer above="white" />
      <MobileTrialAction />
    </div>
  );
}
