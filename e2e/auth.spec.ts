import { test, expect } from '@playwright/test';

test.describe('Auth page', () => {
  test('renders sign-in form', async ({ page }) => {
    await page.goto('/auth');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });

  test('has sign-up toggle', async ({ page }) => {
    await page.goto('/auth');
    const toggle = page.getByText(/sign up/i);
    await expect(toggle.first()).toBeVisible();
  });

  test('sign-up toggle switches form mode', async ({ page }) => {
    await page.goto('/auth');
    // Default mode is sign-in
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();

    // Click toggle to switch to sign-up
    await page.getByText(/need an account/i).click();
    await expect(page.getByRole('button', { name: 'Sign up' })).toBeVisible();
    await expect(page.getByText(/have an account/i)).toBeVisible();

    // Click toggle back to sign-in
    await page.getByText(/have an account/i).click();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  });

  test('shows validation for empty email', async ({ page }) => {
    await page.goto('/auth');
    // Submit with empty fields — browser validation should prevent submission
    const emailInput = page.locator('input[type="email"]');
    await expect(emailInput).toHaveAttribute('required', '');
  });

  test('shows validation for short password', async ({ page }) => {
    await page.goto('/auth');
    const passwordInput = page.locator('input[type="password"]');
    await expect(passwordInput).toHaveAttribute('required', '');
    await expect(passwordInput).toHaveAttribute('minlength', '6');
  });

  test('OAuth buttons are present', async ({ page }) => {
    await page.goto('/auth');
    await expect(page.getByText('Continue with Google')).toBeVisible();
    await expect(page.getByText('Continue with Apple')).toBeVisible();
  });

  test('returnTo parameter is preserved in page state', async ({ page }) => {
    await page.goto('/auth?returnTo=/design');
    // The form should still render with the returnTo in the URL
    await expect(page.locator('input[type="email"]')).toBeVisible();
    expect(page.url()).toContain('returnTo=/design');
  });
});

test.describe('OAuth callback redirect', () => {
  test('redirects to /library (then /auth) when no code provided', async ({ page }) => {
    // Without a valid code, callback redirects to /library, which redirects
    // unauthenticated users to /auth — so we end up on /auth.
    await page.goto('/auth/callback');
    await page.waitForURL(/\/auth(\?|$)/, { waitUntil: 'commit' });
    expect(page.url()).toContain('/auth');
  });

  test('respects returnTo parameter', async ({ page }) => {
    await page.goto('/auth/callback?returnTo=/design');
    await page.waitForURL('**/design', { waitUntil: 'commit' });
    expect(page.url()).toContain('/design');
  });

  test('ignores absolute URL in returnTo', async ({ page }) => {
    // An absolute URL in returnTo should be rejected — falls back to /library,
    // which redirects unauthenticated users to /auth.
    await page.goto('/auth/callback?returnTo=https://evil.com');
    await page.waitForURL(/\/auth(\?|$)/, { waitUntil: 'commit' });
    expect(page.url()).toContain('/auth');
  });
});
