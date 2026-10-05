import Hero from './sections/Hero';
import Problem from './sections/Problem';
import Features from './sections/Features';
import EarlyAccess from './sections/EarlyAccess';
import FAQ from './sections/FAQ';
import Footer from './sections/Footer';
import MobileTrialAction from './components/MobileTrialAction';

export default function App() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-dawn text-ink">
      <Hero />
      <main>
        <Problem />
        <Features />
        <EarlyAccess tone="afternoon" />
        <FAQ tone="dusk" />
      </main>
      <Footer />
      <MobileTrialAction />
    </div>
  );
}
