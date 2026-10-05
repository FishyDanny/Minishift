import Button from './components/Button';
import Container from './components/Container';
import Field from './components/Field';
import MobileTrialAction from './components/MobileTrialAction';
import SiteHeader from './components/SiteHeader';
import { availabilityNote, primaryAction } from './config';
import FAQ from './sections/FAQ';
import Footer from './sections/Footer';
import EarlyAccess from './sections/EarlyAccess';

// Served at /pricing/, which stays as the path so existing links keep working.
export default function EarlyAccessPage() {
  const action = primaryAction();

  return (
    <div className="min-h-screen overflow-x-hidden bg-dawn text-ink">
      <SiteHeader current="early-access" />
      <main>
        <Field tone="dawn" className="pb-20 pt-12 sm:pb-28 sm:pt-16">
          <Container>
            <h1 className="t-display max-w-5xl">
              Free early access, with every feature included.
            </h1>
            <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_0.8fr] lg:items-start lg:gap-16">
              <p className="t-lede max-w-xl">
                Minishift is still being worked on, so things may change. While
                it&rsquo;s in early access there&rsquo;s nothing to pay.
              </p>
              <div>
                <Button href={action.href} label={action.ariaLabel}>
                  {action.label}
                </Button>
                <p className="mt-4 max-w-md text-base leading-6 text-ink-soft">
                  {availabilityNote()}
                </p>
              </div>
            </div>
          </Container>
        </Field>
        <EarlyAccess tone="morning" />
        <FAQ tone="noon" />
      </main>
      <Footer />
      <MobileTrialAction />
    </div>
  );
}
