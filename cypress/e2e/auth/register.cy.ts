describe('User Registration', () => {
  beforeEach(() => {
    cy.clearSession();
    cy.visit('/register');
  });

  it('should display the registration form', () => {
    cy.contains('Create your account').should('be.visible');
    cy.get('input[type="text"]').should('have.length.at.least', 2);
    cy.get('input[type="email"]').should('be.visible');
    cy.get('input[type="password"]').should('be.visible');
    cy.contains('Organisation Name').should('be.visible');
  });

  it('should successfully register a new user with a new organization', () => {
    const timestamp = Date.now();
    const userData = {
      firstName: 'Test',
      lastName: 'User',
      email: `test.user.${timestamp}@example.com`,
      password: 'TestPassword123!',
      companyName: `Test Company ${timestamp}`,
    };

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

    // Registering signs the new owner straight in (24c2e90), so they land on
    // the dashboard inside the app shell rather than on the login page. The
    // fallback path (signed up, but the automatic sign-in failed) stays on
    // /register and then goes to /login, so it cannot satisfy this.
    cy.url({ timeout: 10000 }).should('include', '/dashboard');
    cy.get('[data-testid="nav-dashboard"]').should('be.visible');
  });

  it('should show error when registering with an existing email', () => {
    const timestamp = Date.now();
    const userData = {
      firstName: 'Duplicate',
      lastName: 'User',
      email: `duplicate.${timestamp}@example.com`,
      password: 'TestPassword123!',
      companyName: `Duplicate Company ${timestamp}`,
    };

    cy.request({
      method: 'POST',
      url: `${Cypress.env('apiUrl')}/auth/register`,
      body: userData,
      failOnStatusCode: false,
    });

    cy.wait(1000);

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

    cy.get('[role="alert"]', { timeout: 10000 }).should('be.visible');
  });

  it('should validate required fields', () => {
    cy.get('button[type="submit"]').click();

    cy.get('input[type="text"]:invalid').should('exist');
  });

  it('should allow registration with an invite code', () => {
    const timestamp = Date.now();

    cy.get('input[value="join"]').check();

    cy.get('input[type="text"]').first().type('Invited');
    cy.get('input[type="text"]').eq(1).type('User');
    cy.get('input[type="email"]').type(`invited.${timestamp}@example.com`);
    cy.get('input[type="password"]').type('TestPassword123!');

    cy.contains('Organisation Invite Code').should('be.visible');
  });

  it('should navigate to login page from registration', () => {
    cy.contains('Sign in').click();
    cy.url().should('include', '/login');
  });
});
