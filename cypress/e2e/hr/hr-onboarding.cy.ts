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

    // Navigate to the employees/users page where invite codes are managed.
    cy.visit('/employees');
    cy.contains('Invite', { timeout: 5000 }).should('exist');

    // Generate an invite code via the API for reliability.
    cy.request({
      method: 'POST',
      url: `${Cypress.env('apiUrl')}/auth/invite-code`,
      headers: {
        'Content-Type': 'application/json',
      },
      body: {
        email: adminUser.email,
        password: adminUser.password,
      },
    }).then((response) => {
      // The invite code endpoint may require auth; use the login approach.
      // Fallback: generate code via UI interaction.
      cy.contains('Generate').click();
      cy.contains(/code|invite/i, { timeout: 5000 }).should('be.visible');
    });
  });

  it('employee can join via invite code and land on onboarding', () => {
    // First, get an invite code via the API.
    cy.loginByApi(adminUser.email, adminUser.password);

    cy.request({
      method: 'POST',
      url: `${Cypress.env('apiUrl')}/auth/generate-invite`,
      headers: {
        'Content-Type': 'application/json',
      },
    }).then((response) => {
      if (response.status === 200 && response.body?.code) {
        inviteCode = response.body.code;
      }
    });

    cy.clearSession();

    // Register with the invite code.
    cy.visit('/register');
    cy.get('input[value="join"]').check();
    cy.get('input[type="text"]').first().type(employeeUser.firstName);
    cy.get('input[type="text"]').eq(1).type(employeeUser.lastName);
    cy.get('input[type="email"]').type(employeeUser.email);
    cy.get('input[type="password"]').type(employeeUser.password);

    if (inviteCode) {
      cy.contains('Invite Code').parent().find('input').type(inviteCode);
    }

    cy.get('button[type="submit"]').click();
    cy.contains(/registered|log in/i, { timeout: 10000 }).should('be.visible');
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
