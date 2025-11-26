import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:3000',
    specPattern: 'cypress/e2e/**/*.cy.{js,jsx,ts,tsx}',
    supportFile: 'cypress/support/e2e.ts',
    fixturesFolder: 'cypress/fixtures',
    screenshotsFolder: 'cypress/screenshots',
    videosFolder: 'cypress/videos',
    
    defaultCommandTimeout: 10000,
    requestTimeout: 10000,
    responseTimeout: 10000,
    
    viewportWidth: 1280,
    viewportHeight: 720,
    
    video: false,
    screenshotOnRunFailure: false,
    
    setupNodeEvents(on, config) {
      return config;
    },
    
    env: {
      apiUrl: 'http://localhost:3080',
    },
  },
});
