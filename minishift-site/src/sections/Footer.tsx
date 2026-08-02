import Container from '../components/Container';
import Button from '../components/Button';

const APP_URL = import.meta.env.VITE_APP_URL || 'http://localhost:3000';

export default function Footer() {
  return (
    <footer className="bg-gray-900 py-12 sm:py-16">
      <Container>
        <div className="flex flex-col items-center justify-between gap-8 sm:flex-row">
          <div className="flex flex-col items-center gap-4 sm:items-start">
            <span className="text-xl font-bold text-white">Minishift</span>
            <p className="text-sm text-gray-400">
              Smarter rostering for Australian small business.
            </p>
          </div>
          <div className="flex flex-col items-center gap-4 sm:items-end">
            <Button href={`${APP_URL}/register`} variant="primary">
              Start free trial
            </Button>
            <p className="text-xs text-gray-500">
              &copy; {new Date().getFullYear()} Minishift. All rights reserved.
            </p>
          </div>
        </div>
      </Container>
    </footer>
  );
}
