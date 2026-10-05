import Button from './components/Button';
import Container from './components/Container';
import MobileTrialAction from './components/MobileTrialAction';
import Sheet from './components/Sheet';
import SiteHeader from './components/SiteHeader';
import { availabilityNote, primaryAction } from './config';
import FAQ from './sections/FAQ';
import Footer from './sections/Footer';
import EarlyAccess from './sections/EarlyAccess';

// Served at /pricing/, which stays as the path so existing links keep working.
export default function EarlyAccessPage() {
  const action = primaryAction();

  return (
    <div className="min-h-screen overflow-x-hidden bg-sheet text-ink">
      <SiteHeader current="early-access" />
      <main>
        <Sheet tone="canary" className="pb-16 pt-12 sm:pb-24 sm:pt-16">
          <Container>
            <h1 className="printed max-w-5xl text-[clamp(3.25rem,9vw,6rem)]">
              Free early access, with every feature included.
            </h1>
            <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_0.8fr] lg:items-start lg:gap-16">
              <p className="max-w-xl text-lg leading-8">
                Minishift is still being worked on, so things may change. While
                it&rsquo;s in early access there&rsquo;s nothing to pay.
              </p>
              <div>
                <Button href={action.href} label={action.ariaLabel}>
                  {action.label}
                </Button>
                <p className="mt-4 max-w-md text-sm leading-6 text-ink-soft">
                  {availabilityNote()}
                </p>
              </div>
            </div>
          </Container>
        </Sheet>
        <EarlyAccess tone="white" above="canary" />
        <FAQ tone="rose" above="white" />
      </main>
      <Footer above="rose" />
      <MobileTrialAction />
    </div>
  );
}
