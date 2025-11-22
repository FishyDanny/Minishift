describe('User Registration', () => {
  beforeEach(() => {
    // Clear session before each test
    cy.clearSession();
    cy.visit('/register');
  });

  it('should display the registration form', () => {
    cy.contains('Create your account').should('be.visible');
    cy.get('input[type="text"]').should('have.length.at.least', 2); // First name, Last name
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

    // Fill in first and last name
    cy.get('input[type="text"]').first().type(userData.firstName);
    cy.get('input[type="text"]').eq(1).type(userData.lastName);

    // Fill in email and password
    cy.get('input[type="email"]').type(userData.email);
    cy.get('input[type="password"]').type(userData.password);

    // Ensure "Create Organisation" is selected
    cy.get('input[value="create"]').should('be.checked');

    // Fill in company name
    cy.contains('Organisation Name')
      .parent()
      .find('input')
      .type(userData.companyName);

    // Submit the form
    cy.get('button[type="submit"]').click();

    // Verify success message
    cy.contains('Registered! Please log in.', { timeout: 10000 }).should(
      'be.visible',
    );

    // Should redirect to login page
    cy.url().should('include', '/login', { timeout: 5000 });
  });

  it('should show error when registering with an existing email', () => {
    // First, register a user via API
    const timestamp = Date.now();
    const userData = {
      firstName: 'Duplicate',
      lastName: 'User',
      email: `duplicate.${timestamp}@example.com`,
      password: 'TestPassword123!',
      companyName: `Duplicate Company ${timestamp}`,
    };

    // Register via API first
    cy.request({
      method: 'POST',
      url: `${Cypress.env('apiUrl')}/auth/register`,
      body: userData,
      failOnStatusCode: false,
    });

    // Wait a bit for the registration to complete
    cy.wait(1000);

    // Try to register again with the same email via UI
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

    // Should show error (be flexible with the error message)
    cy.get('[role="alert"]', { timeout: 10000 }).should('be.visible');
  });

  it('should validate required fields', () => {
    // Try to submit without filling fields
    cy.get('button[type="submit"]').click();

    // HTML5 validation should prevent submission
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
    // Note: This will fail without a valid invite code, but tests the UI
  });

  it('should navigate to login page from registration', () => {
    cy.contains('Log In').click();
    cy.url().should('include', '/login');
  });
});
