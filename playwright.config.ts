import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'off',
  },

  projects: [
    // --- Tier 1: Lightweight pages (no /design) ---
    {
      name: 'lightweight',
      testIgnore: /design\//,
      testMatch: '*.spec.ts',
      use: { viewport: { width: 1280, height: 800 } },
    },

    // --- Tier 2: Desktop /design workspace (1280×800) ---
    {
      name: 'desktop-workspace',
      testMatch: 'design/workspace-load.spec.ts',
      use: { viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'desktop-views',
      testMatch: 'design/view-switching.spec.ts',
      use: { viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'desktop-params',
      testMatch: 'design/parameter-changes.spec.ts',
      use: { viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'desktop-composed',
      testMatch: 'design/composed-page.spec.ts',
      use: { viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'desktop-export',
      testMatch: 'design/export-controls.spec.ts',
      use: { viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'desktop-rib',
      testMatch: 'design/rib-download.spec.ts',
      use: { viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'desktop-perf',
      testMatch: 'design/performance.spec.ts',
      use: { viewport: { width: 1280, height: 800 } },
    },

    // --- Tier 3: Mobile /design (375×812) ---
    {
      name: 'mobile-layout',
      testMatch: 'design/mobile-layout.spec.ts',
      use: { viewport: { width: 375, height: 812 } },
    },
    {
      name: 'mobile-drawer',
      testMatch: 'design/mobile-drawer.spec.ts',
      use: { viewport: { width: 375, height: 812 } },
    },

    // --- Tier 4: Tablet /design (768×1024) ---
    {
      name: 'tablet-layout',
      testMatch: 'design/tablet-layout.spec.ts',
      use: { viewport: { width: 768, height: 1024 } },
    },
    {
      name: 'tablet-params',
      testMatch: 'design/tablet-parameters.spec.ts',
      use: { viewport: { width: 768, height: 1024 } },
    },
  ],

  webServer: {
    command: 'npm run start',
    port: 3000,
    reuseExistingServer: true,
  },
});
