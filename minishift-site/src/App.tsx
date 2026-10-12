import Hero from './sections/Hero';
import Problem from './sections/Problem';
import Features from './sections/Features';
import EarlyAccess from './sections/EarlyAccess';
import FAQ from './sections/FAQ';
import Footer from './sections/Footer';
import MobileTrialAction from './components/MobileTrialAction';
import SiteHeader from './components/SiteHeader';

export default function App() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-ground text-ink">
      <SiteHeader />
      <main id="main">
        <Hero />
        <Problem />
        <Features />
        <EarlyAccess />
        <FAQ />
      </main>
      <Footer />
      <MobileTrialAction />
    </div>
  );
}
