import Button from './components/Button';
import MobileTrialAction from './components/MobileTrialAction';
import Section from './components/Section';
import SiteHeader from './components/SiteHeader';
import { availabilityNote, primaryAction } from './config';
import FAQ from './sections/FAQ';
import Footer from './sections/Footer';
import EarlyAccess from './sections/EarlyAccess';

// Served at /pricing/, which stays as the path so existing links keep working.
export default function EarlyAccessPage() {
  const action = primaryAction();

  return (
    <div className="min-h-screen overflow-x-hidden bg-ground text-ink">
      <SiteHeader />
      <main>
        <Section label="Minishift early access" tone="ground">
          <h1 className="max-w-[20ch] text-[clamp(2.125rem,1.5rem+2vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.025em]">
            Free early access, with every feature included.
          </h1>
          <p className="mt-6 max-w-[40rem] text-[1.1875rem] leading-[1.65] text-ink-2">
            Minishift is still being worked on, so things may change. While
            it&rsquo;s in early access there&rsquo;s nothing to pay.
          </p>
          <Button href={action.href} className="mt-8" label={action.ariaLabel}>
            {action.label}
          </Button>
          <p className="mt-5 max-w-[32rem] text-sm leading-6 text-ink-3">
            {availabilityNote()}
          </p>
        </Section>
        <EarlyAccess />
        <FAQ />
      </main>
      <Footer />
      <MobileTrialAction />
    </div>
  );
}
