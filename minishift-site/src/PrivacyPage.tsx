import Button from './components/Button';
import Container from './components/Container';
import MobileTrialAction from './components/MobileTrialAction';
import SiteHeader from './components/SiteHeader';
import { primaryAction } from './config';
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
    body: 'A static hosting provider serves these files and may process ordinary request information such as IP address, browser details and requested pages in its infrastructure logs. No analytics or tracking script runs on this site. The specific provider and the production data region are named before hosted accounts open.',
  },
  {
    number: '03',
    title: 'The Minishift product is separate',
    body: 'Sign-up links open the separate Minishift product interface. Its hosted backend is still being prepared, and its production data location will be published before self-serve hosted accounts open.',
  },
  {
    number: '04',
    title: 'No advertising profile',
    body: 'There is no advertising pixel, behavioural profile or data sale on this site. If privacy-first traffic measurement is enabled later, this page will be updated before that deployment.',
  },
] as const;

export default function PrivacyPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-paper text-ink">
      <SiteHeader />
      <main>
        <section className="border-b border-ink/20 py-16 sm:py-24">
          <Container>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-signal">
              Privacy at Minishift
            </p>
            <h1 className="mt-5 max-w-5xl font-display text-5xl leading-[0.95] tracking-tight sm:text-7xl">
              What this marketing site stores: almost nothing.
            </h1>
            <p className="mt-7 max-w-2xl text-lg leading-8 text-ink-soft">
              The site explains Minishift and links to its registration screen.
              It does not collect product or workforce data.
            </p>
          </Container>
        </section>
        <section className="bg-cream py-16 sm:py-24">
          <Container>
            <div className="border-t border-ink">
              {privacySections.map((section) => (
                <article
                  key={section.number}
                  className="grid gap-4 border-b border-ink/25 py-8 sm:grid-cols-[5rem_0.8fr_1.2fr] sm:gap-8 sm:py-10"
                >
                  <span className="font-display text-2xl text-signal">
                    {section.number}
                  </span>
                  <h2 className="font-display text-2xl leading-tight sm:text-3xl">
                    {section.title}
                  </h2>
                  <p className="max-w-2xl text-base leading-7 text-ink-soft">
                    {section.body}
                  </p>
                </article>
              ))}
            </div>
            <div className="mt-12 border-l-4 border-signal bg-paper p-6 sm:p-8">
              <h2 className="font-display text-3xl">
                Current service availability
              </h2>
              <p className="mt-3 max-w-2xl leading-7 text-ink-soft">
                The registration interface is public, but hosted backend access
                is not yet production-ready. Do not enter real workforce data
                until Minishift publishes its production region and opens hosted
                accounts.
              </p>
              <Button
                href={primaryAction().href}
                className="mt-6"
                label={primaryAction().ariaLabel}
              >
                View the registration screen
              </Button>
            </div>
          </Container>
        </section>
      </main>
      <Footer />
      <MobileTrialAction />
    </div>
  );
}
