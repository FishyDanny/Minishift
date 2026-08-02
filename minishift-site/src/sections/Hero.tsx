import Container from '../components/Container';
import Button from '../components/Button';

const APP_URL = import.meta.env.VITE_APP_URL || 'http://localhost:3000';

export default function Hero() {
  return (
    <header className="relative overflow-hidden bg-gradient-to-br from-brand-50 via-white to-brand-100 pb-20 pt-24 sm:pt-32">
      <Container>
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
            Rostering that keeps you{' '}
            <span className="text-brand-600">compliant</span>
          </h1>
          <p className="mt-6 text-lg leading-8 text-gray-600 sm:text-xl">
            Minishift is the auto-scheduler built for Australian small
            businesses. It enforces award compliance, lets your team trade
            shifts, and handles HR — all from $29/mo.
          </p>
          <div className="mt-10 flex items-center justify-center gap-x-4">
            <Button href={`${APP_URL}/register`} variant="primary">
              Start free trial
            </Button>
            <Button href="#features" variant="outline">
              See how it works
            </Button>
          </div>
          <p className="mt-4 text-sm text-gray-500">
            14-day trial, no card required. Cancel anytime.
          </p>
        </div>
      </Container>
    </header>
  );
}
