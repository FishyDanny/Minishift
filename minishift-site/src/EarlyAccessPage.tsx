import Button from './components/Button';
import Container from './components/Container';
import MobileTrialAction from './components/MobileTrialAction';
import SiteHeader from './components/SiteHeader';
import { primaryAction } from './config';
import FAQ from './sections/FAQ';
import Footer from './sections/Footer';
import EarlyAccess from './sections/EarlyAccess';

// Served at /pricing/, which stays as the path so existing links keep working.
export default function EarlyAccessPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-paper text-ink">
      <SiteHeader />
      <main>
        <section className="border-b border-ink/20 py-16 sm:py-20">
          <Container>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-signal">
              Minishift early access
            </p>
            <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_0.7fr] lg:items-end">
              <h1 className="max-w-4xl font-display text-5xl leading-[0.95] tracking-tight sm:text-7xl">
                Free early access, with every feature included.
              </h1>
              <div>
                <p className="text-lg leading-8 text-ink-soft">
                  Minishift is still being worked on, so things may change.
                  While it&rsquo;s in early access there&rsquo;s nothing to pay.
                </p>
                <Button
                  href={primaryAction().href}
                  className="mt-6"
                  label={primaryAction().ariaLabel}
                >
                  {primaryAction().label}
                </Button>
                <p className="mt-3 text-sm leading-6 text-ink-soft">
                  The registration screen is public; hosted backend access is
                  still being prepared.
                </p>
              </div>
            </div>
          </Container>
        </section>
        <EarlyAccess />
        <FAQ />
      </main>
      <Footer />
      <MobileTrialAction />
    </div>
  );
}
