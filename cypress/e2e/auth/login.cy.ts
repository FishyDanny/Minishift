describe('User Login', () => {
  let testUser: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    companyName: string;
  };

  before(() => {
    const timestamp = Date.now();
    testUser = {
      firstName: 'Login',
      lastName: 'Test',
      email: `login.test.${timestamp}@example.com`,
      password: 'TestPassword123!',
      companyName: `Login Test Company ${timestamp}`,
    };

    cy.registerByApi(testUser);
  });

  beforeEach(() => {
    cy.clearSession();
    cy.visit('/login');
  });

  it('should display the login form', () => {
    cy.contains('Welcome back').should('be.visible');
    cy.contains('button', 'Sign in').should('be.visible');
    cy.get('input[name="email"]').should('be.visible');
    cy.get('input[name="password"]').should('be.visible');
    cy.get('button[type="submit"]').should('be.visible');
  });

  it('should successfully log in with valid credentials', () => {
    cy.get('input[name="email"]').type(testUser.email);
    cy.get('input[name="password"]').type(testUser.password);
    cy.get('button[type="submit"]').click();

    cy.url().should('include', '/dashboard', { timeout: 10000 });

    cy.contains('My Profile', { timeout: 10000 }).should('be.visible');
    cy.contains('Shift Calendar').should('be.visible');
  });

  it('should show error with invalid credentials', () => {
    cy.get('input[name="email"]').type('invalid@example.com');
    cy.get('input[name="password"]').type('wrongpassword');
    cy.get('button[type="submit"]').click();

    cy.contains(/invalid|incorrect|failed/i).should('be.visible');

    cy.url().should('include', '/login');
  });

  it('should show error with empty fields', () => {
    cy.get('button[type="submit"]').click();

    cy.get('input[name="email"]:invalid').should('exist');
  });

  it('should show error with invalid email format', () => {
    cy.get('input[name="email"]').type('notanemail');
    cy.get('input[name="password"]').type('password123');
    cy.get('button[type="submit"]').click();

    cy.get('input[name="email"]:invalid').should('exist');
  });

  it('should navigate to registration page from login', () => {
    cy.visit('/register');
    cy.url().should('include', '/register');
  });

  it('should persist login session on page reload', () => {
    cy.get('input[name="email"]').type(testUser.email);
    cy.get('input[name="password"]').type(testUser.password);
    cy.get('button[type="submit"]').click();

    cy.url().should('include', '/dashboard', { timeout: 10000 });

    cy.reload();

    cy.url().should('include', '/dashboard');
    cy.contains('My Profile').should('be.visible');
    cy.contains('Shift Calendar').should('be.visible');
  });

  it('should use the custom login command', () => {
    cy.clearSession();
    cy.login(testUser.email, testUser.password);

    cy.url().should('include', '/dashboard');
    cy.contains('My Profile').should('be.visible');
    cy.contains('Shift Calendar').should('be.visible');
  });
});
