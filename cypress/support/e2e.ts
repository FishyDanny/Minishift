// Import commands.js using ES2015 syntax:
import './commands';

// Import testing library commands
import '@testing-library/cypress/add-commands';

// Alternatively you can use CommonJS syntax:
// require('./commands')

// Hide fetch/XHR requests from command log for cleaner output (optional)
// Cypress.on('window:before:load', (win) => {
//   const originalFetch = win.fetch;
//   win.fetch = function (...args) {
//     return originalFetch(...args);
//   };
// });

// Prevent Cypress from failing tests on uncaught exceptions
// You might want to be more selective about which errors to ignore
Cypress.on('uncaught:exception', (err, _runnable) => {
  // returning false here prevents Cypress from failing the test
  // You can add conditions to only ignore specific errors
  console.error('Uncaught exception:', err.message);
  return false;
});
