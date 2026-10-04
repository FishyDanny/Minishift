/// <reference types="cypress" />

// Get element by data-testid
Cypress.Commands.add('getByTestId', (testId: string) => {
  return cy.get(`[data-testid="${testId}"]`);
});

// login via UI
Cypress.Commands.add('login', (email: string, password: string) => {
  cy.visit('/login');
  cy.get('input[name="email"]').type(email);
  cy.get('input[name="password"]').type(password);
  cy.get('button[type="submit"]').click();

  cy.url().should('include', '/dashboard', { timeout: 10000 });
});

// login via API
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

    const user = {
      id: response.body.user.id,
      email: response.body.user.email,
    };

    cy.request({
      method: 'POST',
      url: `${Cypress.env('apiUrl')}/auth/profile`,
      body: { userId: user.id },
    }).then((profileRes) => {
      const fullUser = { ...user, ...profileRes.body };

      cy.window().then((win) => {
        win.localStorage.setItem('user', JSON.stringify(fullUser));
      });
    });
  });
});

// register via UI
Cypress.Commands.add('register', (userData) => {
  cy.visit('/register');

  cy.get('input[type="text"]').first().type(userData.firstName);
  cy.get('input[type="text"]').eq(1).type(userData.lastName);

  cy.get('input[type="email"]').type(userData.email);
  cy.get('input[type="password"]').type(userData.password);

  cy.get('input[value="create"]').should('be.checked');

  cy.contains('Organisation Name')
    .parent()
    .find('input')
    .type(userData.companyName);

  cy.get('button[type="submit"]').click();

  // Registering signs the new owner straight in and opens the dashboard.
  cy.url({ timeout: 10000 }).should('include', '/dashboard');
});

// register via API
Cypress.Commands.add('registerByApi', (userData) => {
  // The API takes either a companyName (creates a workspace) or an inviteCode
  // (joins an existing one) and rejects a body with neither, so only the field
  // that was supplied is sent.
  cy.request({
    method: 'POST',
    url: `${Cypress.env('apiUrl')}/auth/register`,
    body: {
      firstName: userData.firstName,
      lastName: userData.lastName,
      email: userData.email,
      password: userData.password,
      ...(userData.companyName ? { companyName: userData.companyName } : {}),
      ...(userData.inviteCode ? { inviteCode: userData.inviteCode } : {}),
    },
  }).then((response) => {
    expect(response.status).to.eq(200);
  });
});

// Mints a single-use invite code as the given admin and yields the code
// string. Session auth is cookie-based, so logging in by API leaves the
// cookie on the jar that the follow-up request reuses.
Cypress.Commands.add(
  'inviteCodeByApi',
  (email, password, role = 'employee') => {
    cy.request({
      method: 'POST',
      url: `${Cypress.env('apiUrl')}/auth/login`,
      body: { email, password },
    });

    return cy
      .request({
        method: 'POST',
        url: `${Cypress.env('apiUrl')}/auth/generate-code`,
        body: { role },
      })
      .then((response) => {
        expect(response.status).to.eq(200);
        expect(response.body.code).to.be.a('string');
        expect(response.body.code).to.have.length.greaterThan(0);
        return response.body.code as string;
      });
  },
);

Cypress.Commands.add('logout', () => {
  cy.visit('/profile');
  cy.contains('button', 'Sign out').click();
  cy.url().should('include', '/login');
});

Cypress.Commands.add('clearSession', () => {
  cy.clearCookies();
  cy.clearLocalStorage();
  cy.window().then((win) => {
    win.sessionStorage.clear();
  });
});

/* eslint-disable @typescript-eslint/no-namespace */
declare global {
  namespace Cypress {
    interface Chainable {
      login(_email: string, _password: string): Chainable<void>;

      loginByApi(_email: string, _password: string): Chainable<void>;

      register(_userData: {
        firstName: string;
        lastName: string;
        email: string;
        password: string;
        companyName: string;
      }): Chainable<void>;

      registerByApi(_userData: {
        firstName: string;
        lastName: string;
        email: string;
        password: string;
        companyName?: string;
        inviteCode?: string;
      }): Chainable<void>;

      inviteCodeByApi(
        _email: string,
        _password: string,
        _role?: string,
      ): Chainable<string>;

      logout(): Chainable<void>;

      clearSession(): Chainable<void>;

      getByTestId(_testId: string): Chainable<JQuery<HTMLElement>>;
    }
  }
}
/* eslint-enable @typescript-eslint/no-namespace */

export {};
