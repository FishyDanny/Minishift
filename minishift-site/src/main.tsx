import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import ComparePage from './ComparePage';
import EarlyAccessPage from './EarlyAccessPage';
import PrivacyPage from './PrivacyPage';
import { pageKindForPath } from './routes';
import './index.css';

function CurrentPage() {
  switch (pageKindForPath(window.location.pathname)) {
    case 'pricing':
      return <EarlyAccessPage />;
    case 'privacy':
      return <PrivacyPage />;
    case 'compare':
      return <ComparePage />;
    default:
      return <App />;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CurrentPage />
  </StrictMode>,
);
