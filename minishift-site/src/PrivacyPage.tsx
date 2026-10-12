import Button from './components/Button';
import { FEEDBACK_EMAIL } from './content.ts';
import MobileTrialAction from './components/MobileTrialAction';
import Section from './components/Section';
import SiteHeader from './components/SiteHeader';
import { availabilityNote, isBackendLive, primaryAction } from './config';
import Footer from './sections/Footer';

const privacySections = [
  {
    number: '01',
    title: 'Data this site receives',
    body: 'This marketing site has no form, account, cookies or local storage. It does not receive rosters, employee details, availability or billing information. The Feedback link in the footer opens a separate page: see section 05.',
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
  {
    number: '05',
    title: 'Feedback',
    body: `The Feedback link in the footer opens a separate form on hub.campsitestudios.net, which is not part of this site. Nothing you type there passes through this site, and using it is your choice. If you send a message we keep what you wrote, the page you were on and the time, and your email address only if you tick the box that lets us reply. To limit spam we also keep a scrambled (hashed) form of your connection's IP address, which is not your address, for up to two days. Only the founder can read feedback. It is stored in a Cloudflare D1 database, is not shared or sold, and is deleted 12 months after you send it, or sooner if you ask: email ${FEEDBACK_EMAIL}. Cloudflare keeps database backups for 7 days, so a deleted message, or a removed hash, can stay in one for up to 7 days longer. Cloudflare's request logs for the form also keep its web address, which names this site and the page you came from, for up to 3 days. The form sets no cookies and loads no scripts.`,
  },
] as const;

export default function PrivacyPage() {
  const action = primaryAction();

  return (
    <div className="min-h-screen overflow-x-hidden bg-ground text-ink">
      <SiteHeader />
      <main id="main">
        <Section label="Privacy at Minishift">
          <h1 className="max-w-[24ch] text-display font-semibold">
            What this marketing site stores: almost nothing.
          </h1>
          <p className="mt-6 max-w-[40rem] text-lead text-ink-2">
            The site explains Minishift and points you to sign-up or to
            registering interest by email. It does not collect product or
            workforce data.
          </p>

          {/* role="list": Safari drops list semantics from a list-none list,
              and the clauses are referred to by number. */}
          <ol
            role="list"
            className="m-0 mt-12 list-none border-t border-line-strong p-0"
          >
            {privacySections.map((section) => (
              <li
                key={section.number}
                className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 border-b border-line-strong py-6 sm:grid-cols-[2rem_minmax(0,1fr)] sm:gap-x-8 sm:py-7 lg:grid-cols-[2rem_minmax(0,1fr)_minmax(0,1.4fr)]"
              >
                {/* The clause number shows at every width ("see section 05"):
                    beside the title on a phone, in its own column from 640px. */}
                <span className="tnum pt-0.5 text-sm font-semibold text-ink-3">
                  {section.number}
                </span>
                <h2 className="text-title font-semibold">{section.title}</h2>
                <p className="col-span-2 m-0 text-base leading-7 text-ink-2 sm:col-span-1 sm:col-start-2 lg:col-start-auto">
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
