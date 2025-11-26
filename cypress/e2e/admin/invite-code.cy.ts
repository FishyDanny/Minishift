/// <reference types="cypress" />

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
    it('should navigate to Manage Users page from sidebar', () => {
      cy.login(adminUser.email, adminUser.password);

      cy.get('[data-testid="MenuIcon"]').first().click();

      cy.contains('button', 'Manage Users').click();

      cy.url().should('include', '/manage-users');
      cy.contains('h4', 'Manage Users').should('be.visible');
    });

    it('should generate an invite code for employee role', () => {
      cy.login(adminUser.email, adminUser.password);
      cy.visit('/manage-users');

      cy.contains('h6', 'Generate Invite Code').should('be.visible');

      cy.contains('Role for New User')
        .parent()
        .find('input')
        .should('have.value', 'employee');

      cy.contains('button', 'Generate Invite Code').click();

      cy.get('[role="alert"]', { timeout: 10000 })
        .should('be.visible')
        .and('contain', 'Invite Code:')
        .and('contain', 'Role:')
        .and('contain', 'employee');

      cy.get('[role="alert"]')
        .find('b')
        .first()
        .invoke('text')
        .then((code) => {
          inviteCode = code;
          expect(code).to.have.length.greaterThan(0);
          cy.log(`Generated invite code: ${code}`);
        });
    });

    it('should generate different codes for different roles', () => {
      cy.login(adminUser.email, adminUser.password);
      cy.visit('/manage-users');

      cy.contains('Role for New User')
        .parent()
        .find('[role="combobox"]')
        .click();
      cy.contains('li[role="option"]', 'manager').click();

      cy.contains('button', 'Generate Invite Code').click();

      cy.get('[role="alert"]', { timeout: 10000 })
        .should('be.visible')
        .and('contain', 'Role:')
        .and('contain', 'manager');
    });
  });

  describe('Employee registers with invite code', () => {
    before(() => {
      cy.clearSession();
      cy.login(adminUser.email, adminUser.password);
      cy.visit('/manage-users');

      cy.contains('Role for New User')
        .parent()
        .find('[role="combobox"]')
        .click();
      cy.contains('li[role="option"]', 'employee').click();

      cy.contains('button', 'Generate Invite Code').click();

      cy.get('[role="alert"]', { timeout: 10000 })
        .find('b')
        .first()
        .invoke('text')
        .then((code) => {
          inviteCode = code;
          cy.log(`Invite code for employee registration: ${code}`);
        });

      cy.clearSession();
    });

    it('should show invite code option on registration page', () => {
      cy.visit('/register');

      cy.get('input[value="join"]').check();

      cy.contains('Organisation Invite Code').should('be.visible');

      cy.contains('Organisation Name').should('not.exist');
    });

    it('should successfully register employee with invite code', () => {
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

      cy.get('[role="alert"]', { timeout: 10000 })
        .should('be.visible')
        .and('contain', 'Registered');

      cy.url({ timeout: 10000 }).should('include', '/login');
    });
  });

  describe('Verify both users are in same company', () => {
    it('should show admin and employee have the same company name', () => {
      cy.clearSession();
      cy.login(adminUser.email, adminUser.password);

      cy.contains('My Profile').click();

      cy.get('svg[data-testid="BusinessIcon"]')
        .parent()
        .find('p')
        .invoke('text')
        .as('adminCompanyName');

      cy.clearSession();

      cy.login(employeeUser.email, employeeUser.password);

      cy.contains('My Profile').click();

      cy.get('@adminCompanyName').then((adminCompany) => {
        cy.get('svg[data-testid="BusinessIcon"]')
          .parent()
          .find('p')
          .should('have.text', adminCompany);

        cy.log(`Both users are in company: ${adminCompany}`);
      });
    });

    it('should verify employee has correct role in profile', () => {
      cy.clearSession();
      cy.login(employeeUser.email, employeeUser.password);

      cy.contains('My Profile').click();

      cy.get('svg[data-testid="WorkIcon"]')
        .parent()
        .find('p')
        .should('have.text', 'employee');
    });

    it('should verify admin has correct role in profile', () => {
      cy.clearSession();
      cy.login(adminUser.email, adminUser.password);

      cy.contains('My Profile').click();

      cy.get('svg[data-testid="WorkIcon"]')
        .parent()
        .find('p')
        .should('have.text', 'admin');
    });
  });

  describe('Admin can see employee in company', () => {
    it('should display employee in the employee list', () => {
      cy.clearSession();
      cy.login(adminUser.email, adminUser.password);
      cy.visit('/manage-users');

      cy.contains('h6', 'Change Employee Role').should('be.visible');

      cy.contains('Select Employee').parent().find('[role="combobox"]').click();

      cy.contains(
        'li[role="option"]',
        `${employeeUser.firstName} ${employeeUser.lastName}`,
      ).should('be.visible');

      cy.contains('li[role="option"]', 'Current: employee').should(
        'be.visible',
      );
    });
  });

  describe('Invite code security', () => {
    it('should not allow non-admin users to access manage users page', () => {
      cy.clearSession();
      cy.login(employeeUser.email, employeeUser.password);

      cy.visit('/manage-users');

      cy.url().should('include', '/dashboard');
      cy.url().should('not.include', '/manage-users');
    });

    it('should not show "Manage Users" in employee sidebar', () => {
      cy.clearSession();
      cy.login(employeeUser.email, employeeUser.password);

      cy.get('[data-testid="MenuIcon"]').first().click();

      cy.contains('button', 'Manage Users').should('not.exist');
    });
  });
});
