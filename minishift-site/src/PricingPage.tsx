import Button from './components/Button';
import Container from './components/Container';
import MobileTrialAction from './components/MobileTrialAction';
import SiteHeader from './components/SiteHeader';
import { primaryAction } from './config';
import FAQ from './sections/FAQ';
import Footer from './sections/Footer';
import Pricing from './sections/Pricing';

export default function PricingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-paper text-ink">
      <SiteHeader />
      <main>
        <section className="border-b border-ink/20 py-16 sm:py-20">
          <Container>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-signal">
              Minishift pricing
            </p>
            <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_0.7fr] lg:items-end">
              <h1 className="max-w-4xl font-display text-5xl leading-[0.95] tracking-tight sm:text-7xl">
                Start with the roster. Add HR when the team needs it.
              </h1>
              <div>
                <p className="text-lg leading-8 text-ink-soft">
                  Trial is free for 14 days without a card. Small is A$29 and
                  Pro is A$69 per company each month.
                </p>
                <Button
                  href={primaryAction().href}
                  className="mt-6"
                  label={primaryAction().ariaLabel}
                >
                  Start the 14-day trial
                </Button>
                <p className="mt-3 text-sm leading-6 text-ink-soft">
                  The registration screen is public; hosted backend access is
                  still being prepared.
                </p>
              </div>
            </div>
          </Container>
        </section>
        <Pricing />
        <FAQ />
      </main>
      <Footer />
      <MobileTrialAction />
    </div>
  );
}
