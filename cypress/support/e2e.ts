import './commands';

import '@testing-library/cypress/add-commands';
Cypress.on('uncaught:exception', (err, _runnable) => {
  console.error('Uncaught exception:', err.message);
  return false;
});
