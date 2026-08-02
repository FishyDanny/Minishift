import Hero from './sections/Hero';
import Problem from './sections/Problem';
import Features from './sections/Features';
import Pricing from './sections/Pricing';
import FAQ from './sections/FAQ';
import Footer from './sections/Footer';

export default function App() {
  return (
    <div className="min-h-screen">
      <Hero />
      <Problem />
      <Features />
      <Pricing />
      <FAQ />
      <Footer />
    </div>
  );
}
