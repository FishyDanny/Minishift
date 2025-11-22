/// <reference types="cypress" />

// ***********************************************
// Custom Cypress Commands
// ***********************************************

// Get element by data-testid
Cypress.Commands.add('getByTestId', (testId: string) => {
  return cy.get(`[data-testid="${testId}"]`);
});

// Login via UI
Cypress.Commands.add('login', (email: string, password: string) => {
  cy.visit('/login');
  cy.get('input[name="email"]').type(email);
  cy.get('input[name="password"]').type(password);
  cy.get('button[type="submit"]').click();

  // Wait for redirect to dashboard
  cy.url().should('include', '/dashboard', { timeout: 10000 });
});

// Login via API (faster for test setup)
Cypress.Commands.add('loginByApi', (email: string, password: string) => {
  cy.request({
    method: 'POST',
    url: `${Cypress.env('apiUrl')}/auth/login`,
    body: {
      email,
      password,
    },
  }).then((response) => {
    expect(response.status).to.eq(200);
    // Cookies should be automatically set by the response
  });
});

// Register via UI
Cypress.Commands.add('register', (userData) => {
  cy.visit('/register');

  // Fill in first and last name
  cy.get('input[type="text"]').first().type(userData.firstName);
  cy.get('input[type="text"]').eq(1).type(userData.lastName);

  // Fill in email and password
  cy.get('input[type="email"]').type(userData.email);
  cy.get('input[type="password"]').type(userData.password);

  // Select "Create Organisation" option (should be default)
  cy.get('input[value="create"]').should('be.checked');

  // Fill in company name
  cy.contains('Organisation Name')
    .parent()
    .find('input')
    .type(userData.companyName);

  cy.get('button[type="submit"]').click();

  // Wait for success message
  cy.contains('Registered! Please log in.', { timeout: 10000 }).should(
    'be.visible',
  );
});

// Register via API (faster for test setup)
Cypress.Commands.add('registerByApi', (userData) => {
  cy.request({
    method: 'POST',
    url: `${Cypress.env('apiUrl')}/auth/register`,
    body: {
      firstName: userData.firstName,
      lastName: userData.lastName,
      email: userData.email,
      password: userData.password,
      companyName: userData.companyName,
    },
  }).then((response) => {
    expect(response.status).to.eq(200);
  });
});

// Logout
Cypress.Commands.add('logout', () => {
  // Assuming there's a logout button/link in the header or sidebar
  cy.contains('Logout').click();
  cy.url().should('include', '/login');
});

// Clear session
Cypress.Commands.add('clearSession', () => {
  cy.clearCookies();
  cy.clearLocalStorage();
  cy.window().then((win) => {
    win.sessionStorage.clear();
  });
});

// ***********************************************
// TypeScript Declarations
// ***********************************************

/* eslint-disable @typescript-eslint/no-namespace */
declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Custom command to log in a user via the UI
       * @example cy.login('user@example.com', 'password123')
       */
      login(_email: string, _password: string): Chainable<void>;

      /**
       * Custom command to log in a user via API (faster for test setup)
       * @example cy.loginByApi('user@example.com', 'password123')
       */
      loginByApi(_email: string, _password: string): Chainable<void>;

      /**
       * Custom command to register a new user via the UI
       * @example cy.register({ firstName: 'John', lastName: 'Doe', email: 'john@example.com', password: 'password123', companyName: 'Test Company' })
       */
      register(_userData: {
        firstName: string;
        lastName: string;
        email: string;
        password: string;
        companyName: string;
      }): Chainable<void>;

      /**
       * Custom command to register a new user via API (faster for test setup)
       * @example cy.registerByApi({ firstName: 'John', lastName: 'Doe', email: 'john@example.com', password: 'password123', companyName: 'Test Company' })
       */
      registerByApi(_userData: {
        firstName: string;
        lastName: string;
        email: string;
        password: string;
        companyName: string;
      }): Chainable<void>;

      /**
       * Custom command to log out the current user
       * @example cy.logout()
       */
      logout(): Chainable<void>;

      /**
       * Custom command to clear all cookies and local storage
       * @example cy.clearSession()
       */
      clearSession(): Chainable<void>;

      /**
       * Custom command to get an element by data-testid attribute
       * @example cy.getByTestId('submit-button')
       */
      getByTestId(_testId: string): Chainable<JQuery<HTMLElement>>;
    }
  }
}
/* eslint-enable @typescript-eslint/no-namespace */

export {};
