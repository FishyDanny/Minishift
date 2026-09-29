import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import PricingPage from './PricingPage';
import PrivacyPage from './PrivacyPage';
import { pageKindForPath } from './routes';
import './index.css';

function CurrentPage() {
  switch (pageKindForPath(window.location.pathname)) {
    case 'pricing':
      return <PricingPage />;
    case 'privacy':
      return <PrivacyPage />;
    default:
      return <App />;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CurrentPage />
  </StrictMode>,
);
