/// <reference types="cypress" />

// Covers the self-onboarding path the marketing site sells: an admin generates
// a code, a new starter redeems it during sign-up, and both accounts end up in
// the same workspace with the roles the admin chose.
describe('Admin Invite Code Workflow', () => {
  let adminUser: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    companyName: string;
  };

  let inviteCode: string;
  let employeeUser: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  };

  // Generates a code for `role` from the Employees page and yields it.
  const generateCode = (role: string) => {
    cy.visit('/employees');
    cy.contains('button', 'Invite staff').click();

    cy.contains('Role they will join as')
      .parents('[class*="MuiBox-root"]')
      .first()
      .find('[role="combobox"]')
      .click();
    cy.contains('li[role="option"]', role).click();

    cy.contains('button', 'Generate code').click();

    return cy
      .get('[data-testid="invite-code"]', { timeout: 10000 })
      .should('be.visible')
      .invoke('text')
      .then((text) => text.trim());
  };

  before(() => {
    const timestamp = Date.now();
    adminUser = {
      email: `admin.${timestamp}@example.com`,
      password: 'AdminPass123!',
      firstName: 'Admin',
      lastName: 'User',
      companyName: `TestCompany-${timestamp}`,
    };

    employeeUser = {
      email: `employee.${timestamp}@example.com`,
      password: 'EmployeePass123!',
      firstName: 'Employee',
      lastName: 'Worker',
    };

    cy.registerByApi(adminUser);
  });

  beforeEach(() => {
    cy.clearSession();
  });

  describe('Admin generates invite code', () => {
    it('should navigate to the Employees page from the sidebar', () => {
      cy.login(adminUser.email, adminUser.password);

      cy.get('[data-testid="nav-employees"]').click();

      cy.url().should('include', '/employees');
      cy.contains('Employees').should('be.visible');
      cy.get('[data-testid="employee-directory"]').should('exist');
    });

    it('should generate an invite code for the employee role', () => {
      cy.login(adminUser.email, adminUser.password);

      generateCode('Employee').then((code) => {
        inviteCode = code;
        expect(code).to.have.length.greaterThan(0);
      });
    });

    it('should generate a different code for the manager role', () => {
      cy.login(adminUser.email, adminUser.password);

      generateCode('Manager').then((code) => {
        expect(code).to.have.length.greaterThan(0);
        expect(code).to.not.eq(inviteCode);
      });
    });
  });

  describe('Employee registers with invite code', () => {
    before(() => {
      cy.clearSession();
      cy.login(adminUser.email, adminUser.password);

      // A code is single-use, so the one redeemed below has to be minted here
      // rather than reused from the assertions above.
      generateCode('Employee').then((code) => {
        inviteCode = code;
      });

      cy.clearSession();
    });

    it('should show the invite code field on the registration page', () => {
      cy.visit('/register');

      cy.get('input[value="join"]').check();

      cy.contains('Organisation Invite Code').should('be.visible');
      cy.contains('Organisation Name').should('not.exist');
    });

    it('should successfully register an employee with the invite code', () => {
      cy.visit('/register');

      cy.get('input[type="text"]').first().type(employeeUser.firstName);
      cy.get('input[type="text"]').eq(1).type(employeeUser.lastName);
      cy.get('input[type="email"]').type(employeeUser.email);
      cy.get('input[type="password"]').type(employeeUser.password);

      cy.get('input[value="join"]').check();

      cy.contains('Organisation Invite Code')
        .parent()
        .find('input')
        .type(inviteCode);

      cy.get('button[type="submit"]').click();

      // Registering signs the new starter straight in (24c2e90).
      cy.url({ timeout: 10000 }).should('include', '/dashboard');
      cy.get('[data-testid="nav-dashboard"]').should('be.visible');
    });
  });

  describe('Verify both users are in the same company', () => {
    it('should show the admin and employee in the same workspace', () => {
      // Held in a closure rather than a Cypress alias: an alias built from a
      // query chain is re-run when it is read, so reading it after signing in
      // as the employee would re-query the employee's own page and the
      // comparison would pass against itself.
      let adminWorkspace = '';

      cy.clearSession();
      cy.login(adminUser.email, adminUser.password);
      cy.visit('/profile');

      cy.get('[data-testid="profile-workspace"]')
        .invoke('text')
        .then((text) => {
          adminWorkspace = text.trim();
          expect(adminWorkspace).to.eq(adminUser.companyName);
        });

      cy.clearSession();
      cy.login(employeeUser.email, employeeUser.password);
      cy.visit('/profile');

      cy.get('[data-testid="profile-workspace"]').should(($el) => {
        expect($el.text().trim()).to.eq(adminWorkspace);
      });
    });

    it('should show the employee joined with the employee role', () => {
      cy.clearSession();
      cy.login(employeeUser.email, employeeUser.password);
      cy.visit('/profile');

      cy.get('[data-testid="profile-role"]').should('have.text', 'Employee');
    });

    it('should show the admin has the admin role', () => {
      cy.clearSession();
      cy.login(adminUser.email, adminUser.password);
      cy.visit('/profile');

      cy.get('[data-testid="profile-role"]').should(
        'have.text',
        'Owner / Admin',
      );
    });
  });

  describe('Admin can see the employee in the directory', () => {
    it('should list the new employee', () => {
      cy.clearSession();
      cy.login(adminUser.email, adminUser.password);
      cy.visit('/employees');

      cy.get('[data-testid="employee-directory"]')
        .should('contain', `${employeeUser.firstName} ${employeeUser.lastName}`)
        .and('contain', employeeUser.email);
    });

    it('should let the admin search the directory', () => {
      cy.clearSession();
      cy.login(adminUser.email, adminUser.password);
      cy.visit('/employees');

      cy.get('input[placeholder="Search name or email"]').type(
        employeeUser.firstName,
      );

      cy.get('[data-testid="employee-directory"]')
        .should('contain', employeeUser.firstName)
        .and('not.contain', adminUser.email);
    });
  });

  describe('Invite code security', () => {
    it('should not let a non-admin reach the Employees page', () => {
      cy.clearSession();
      cy.login(employeeUser.email, employeeUser.password);

      cy.visit('/employees');

      cy.url().should('include', '/dashboard');
      cy.url().should('not.include', '/employees');
    });

    it('should not show Employees in the employee sidebar', () => {
      cy.clearSession();
      cy.login(employeeUser.email, employeeUser.password);

      cy.get('[data-testid="nav-employees"]').should('not.exist');
    });
  });
});
