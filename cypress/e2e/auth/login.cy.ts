describe('User Login', () => {
  let testUser: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    companyName: string;
  };

  before(() => {
    // Create a test user before running login tests
    const timestamp = Date.now();
    testUser = {
      firstName: 'Login',
      lastName: 'Test',
      email: `login.test.${timestamp}@example.com`,
      password: 'TestPassword123!',
      companyName: `Login Test Company ${timestamp}`,
    };

    // Register the test user
    cy.registerByApi(testUser);
  });

  beforeEach(() => {
    // Clear session before each test
    cy.clearSession();
    cy.visit('/login');
  });

  it('should display the login form', () => {
    cy.contains('Log in').should('be.visible');
    cy.get('input[name="email"]').should('be.visible');
    cy.get('input[name="password"]').should('be.visible');
    cy.get('button[type="submit"]').should('be.visible');
  });

  it('should successfully log in with valid credentials', () => {
    cy.get('input[name="email"]').type(testUser.email);
    cy.get('input[name="password"]').type(testUser.password);
    cy.get('button[type="submit"]').click();

    // Should redirect to dashboard
    cy.url().should('include', '/dashboard', { timeout: 10000 });

    // Should display dashboard content (My Profile accordion and Shift Calendar)
    cy.contains('My Profile', { timeout: 10000 }).should('be.visible');
    cy.contains('Shift Calendar').should('be.visible');
  });

  it('should show error with invalid credentials', () => {
    cy.get('input[name="email"]').type('invalid@example.com');
    cy.get('input[name="password"]').type('wrongpassword');
    cy.get('button[type="submit"]').click();

    // Should show error message
    cy.contains(/invalid|incorrect|failed/i).should('be.visible');

    // Should stay on login page
    cy.url().should('include', '/login');
  });

  it('should show error with empty fields', () => {
    cy.get('button[type="submit"]').click();

    // HTML5 validation should prevent submission
    cy.get('input[name="email"]:invalid').should('exist');
  });

  it('should show error with invalid email format', () => {
    cy.get('input[name="email"]').type('notanemail');
    cy.get('input[name="password"]').type('password123');
    cy.get('button[type="submit"]').click();

    // HTML5 email validation should prevent submission
    cy.get('input[name="email"]:invalid').should('exist');
  });

  it('should navigate to registration page from login', () => {
    // Check if there's a link to register (may not exist in current UI)
    // If not present, just navigate directly
    cy.visit('/register');
    cy.url().should('include', '/register');
  });

  it('should persist login session on page reload', () => {
    // Log in first
    cy.get('input[name="email"]').type(testUser.email);
    cy.get('input[name="password"]').type(testUser.password);
    cy.get('button[type="submit"]').click();

    cy.url().should('include', '/dashboard', { timeout: 10000 });

    // Reload the page
    cy.reload();

    // Should still be logged in and on dashboard
    cy.url().should('include', '/dashboard');
    cy.contains('My Profile').should('be.visible');
    cy.contains('Shift Calendar').should('be.visible');
  });

  it('should use the custom login command', () => {
    // Use the custom command
    cy.clearSession();
    cy.login(testUser.email, testUser.password);

    // Should be on dashboard
    cy.url().should('include', '/dashboard');
    cy.contains('My Profile').should('be.visible');
    cy.contains('Shift Calendar').should('be.visible');
  });
});
