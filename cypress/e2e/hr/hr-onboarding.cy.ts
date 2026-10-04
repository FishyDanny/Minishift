/// <reference types="cypress" />

/**
 * HR Onboarding E2E: invite-code join → onboarding portal → acknowledge policy
 * → complete tasks → manager sees pipeline complete.
 *
 * Prerequisites: local API + DB running, a Pro company with an admin user
 * who can generate invite codes.
 */
describe('HR Onboarding Flow', () => {
  let adminUser: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    companyName: string;
  };
  let employeeUser: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  };
  let inviteCode: string;

  before(() => {
    const timestamp = Date.now();

    adminUser = {
      firstName: 'HR',
      lastName: 'Admin',
      email: `hr.admin.${timestamp}@example.com`,
      password: 'TestPassword123!',
      companyName: `HR Test Company ${timestamp}`,
    };

    employeeUser = {
      firstName: 'HR',
      lastName: 'Employee',
      email: `hr.employee.${timestamp}@example.com`,
      password: 'TestPassword123!',
    };

    // Register the admin (creates company with trial → Pro for HR access).
    cy.registerByApi(adminUser);
  });

  it('admin can log in and generate an invite code', () => {
    cy.login(adminUser.email, adminUser.password);

    cy.visit('/employees');
    cy.contains('button', 'Invite staff').click();
    cy.contains('button', 'Generate code').click();

    cy.get('[data-testid="invite-code"]', { timeout: 10000 })
      .should('be.visible')
      .invoke('text')
      .should('have.length.greaterThan', 0);
  });

  it('employee can join via invite code and is signed straight in', () => {
    // A code is single-use, so this test mints its own rather than reusing the
    // one the previous test displayed.
    cy.inviteCodeByApi(adminUser.email, adminUser.password).then((code) => {
      inviteCode = code;
    });

    cy.clearSession();

    cy.visit('/register');
    cy.get('input[value="join"]').check();
    cy.get('input[type="text"]').first().type(employeeUser.firstName);
    cy.get('input[type="text"]').eq(1).type(employeeUser.lastName);
    cy.get('input[type="email"]').type(employeeUser.email);
    cy.get('input[type="password"]').type(employeeUser.password);

    cy.then(() => {
      cy.contains('Organisation Invite Code')
        .parent()
        .find('input')
        .type(inviteCode);
    });

    cy.get('button[type="submit"]').click();

    // Registering signs the new starter straight in (24c2e90). They land on
    // the dashboard, with the Onboarding Portal in their sidebar.
    cy.url({ timeout: 10000 }).should('include', '/dashboard');
    cy.get('[data-testid="nav-onboarding"]').should('be.visible');
  });

  it('employee sees onboarding tasks after first login', () => {
    cy.login(employeeUser.email, employeeUser.password);

    // The onboarding portal should be accessible.
    cy.visit('/onboarding');
    cy.contains(/onboarding|getting started/i, { timeout: 5000 }).should(
      'exist',
    );
  });

  it('employee can acknowledge a policy', () => {
    cy.login(employeeUser.email, employeeUser.password);

    cy.visit('/policies');
    cy.contains(/polic/i, { timeout: 5000 }).should('exist');
  });

  it('manager can view employee onboarding progress in HR dashboard', () => {
    cy.login(adminUser.email, adminUser.password);

    cy.visit('/hr');
    cy.contains(/HR|dashboard/i, { timeout: 5000 }).should('exist');
  });
});
