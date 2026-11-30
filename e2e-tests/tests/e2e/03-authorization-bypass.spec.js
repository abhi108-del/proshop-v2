// @ts-check
/**
 * 03 — UNAUTHORIZED ACCESS via the BYPASS testing technique (UI layer).
 *
 * Bypass testing = deliberately skip the normal UI navigation and request a
 * protected resource directly (by typing its URL), bypassing the links/menus
 * that would normally gate it. We assert the client-side route guards
 * (PrivateRoute / AdminRoute) correctly redirect unauthorized users to /login.
 *
 * Protected (logged-in) routes:  /shipping /payment /placeorder /order/:id /profile
 * Admin-only routes:             /admin/orderlist /admin/productlist /admin/userlist
 */
const { test, expect } = require('@playwright/test');
const { SEEDED } = require('../helpers/testData');
const { loginViaUI } = require('../helpers/authHelpers');

const PRIVATE_ROUTES = ['/profile', '/shipping', '/payment', '/placeorder'];
const ADMIN_ROUTES = ['/admin/orderlist', '/admin/productlist', '/admin/userlist'];

test.describe('Bypass: direct-URL access to protected pages', () => {
  // ---- Anonymous user bypassing straight to private pages ----
  for (const route of PRIVATE_ROUTES) {
    test(`TC-11 anonymous user is redirected to login from ${route}`, async ({ page }) => {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login/);
      await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
    });
  }

  // ---- Anonymous user bypassing straight to admin pages ----
  for (const route of ADMIN_ROUTES) {
    test(`TC-12 anonymous user is redirected to login from ${route}`, async ({ page }) => {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login/);
    });
  }

  // ---- Logged-in NON-admin bypassing to admin pages (privilege escalation) ----
  for (const route of ADMIN_ROUTES) {
    test(`TC-13 normal customer cannot reach ${route}`, async ({ page }) => {
      await loginViaUI(page, SEEDED.john); // not an admin
      await page.goto(route);
      // AdminRoute sends non-admins to /login, and because the customer is
      // already logged in, the login page forwards them on to the home page.
      // What matters: they are moved off the admin URL and see no admin data.
      await expect(page).not.toHaveURL(/\/admin\//);
      await expect(
        page.getByRole('heading', { name: /^(Users|Orders|Products)$/ })
      ).toHaveCount(0);
    });
  }

  // ---- Positive control: admin CAN reach the admin pages ----
  test('TC-14 admin user can open the admin user list', async ({ page }) => {
    await loginViaUI(page, SEEDED.admin);
    await page.goto('/admin/userlist');
    await expect(page).toHaveURL(/\/admin\/userlist$/);
    await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();
  });
});
