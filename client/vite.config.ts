import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { searchForWorkspaceRoot } from 'vite';
import { defineConfig } from 'vitest/config';

// The client imports runtime values and types from ../shared through the
// @shared alias, so the dev server must be allowed to serve files from there.
const sharedDir = fileURLToPath(new URL('../shared', import.meta.url));

export default defineConfig({
  plugins: [react()],

  // Create React App only exposed variables prefixed REACT_APP_, and every
  // deploy still sets those names: the client Dockerfile's build args, both
  // compose files, the Pi overlay, Vercel and Render. Accepting the prefix
  // here keeps that config working unchanged. Source reads them as
  // import.meta.env.REACT_APP_*, which Vite replaces at build time exactly
  // as CRA replaced process.env.REACT_APP_*. New variables can use VITE_.
  envPrefix: ['VITE_', 'REACT_APP_'],

  resolve: {
    alias: { '@shared': sharedDir },
  },

  server: {
    // Port 3000 is what CORS_ORIGIN, Cypress's baseUrl and the compose file
    // all expect, so fail rather than drift to another port.
    port: 3000,
    strictPort: true,
    host: true,
    fs: { allow: [searchForWorkspaceRoot(process.cwd()), sharedDir] },
    // Docker on Windows and macOS bind mounts do not deliver file events;
    // the dev compose service sets CHOKIDAR_USEPOLLING=true for that.
    watch: { usePolling: process.env.CHOKIDAR_USEPOLLING === 'true' },
  },

  preview: {
    port: 3000,
    strictPort: true,
    host: true,
  },

  build: {
    // CRA wrote to build/, and the client Dockerfile, vercel.json and
    // render.yaml all publish that folder.
    outDir: 'build',
    emptyOutDir: true,
  },

  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/setupTests.ts'],
    css: false,
    // Create React App's Jest reset every mock before each test, and the
    // suites were written for that; keep it.
    mockReset: true,
  },
});
