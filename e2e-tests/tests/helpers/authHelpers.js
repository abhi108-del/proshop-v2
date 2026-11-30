// @ts-check
/**
 * Reusable authentication helpers.
 *
 * Two independent login paths are provided on purpose:
 *   - loginViaUI:  drives the real login form (used by happy-path / workflow tests)
 *   - loginViaApi: calls POST /api/users/auth directly and returns the session
 *                  cookie (used by API-level and bypass tests, and to speed up
 *                  set-up for tests that are not themselves testing the login UI)
 *
 * ProShop v2 stores the JWT in an HTTP-only cookie named "jwt" and mirrors the
 * (non-sensitive) user object in localStorage under the key "userInfo". Tests
 * that manipulate the session rely on this split.
 */
const { expect } = require('@playwright/test');
const { BACKEND_URL } = require('./testData');

const JWT_COOKIE = 'jwt';
const USERINFO_KEY = 'userInfo';

/**
 * Log in through the UI and wait until the header reflects the logged-in state.
 * @param {import('@playwright/test').Page} page
 * @param {{email:string, password:string}} user
 */
async function loginViaUI(page, user) {
  await page.goto('/login');
  await page.getByPlaceholder('Enter email').fill(user.email);
  await page.getByPlaceholder('Enter password').fill(user.password);
  await page.getByRole('button', { name: 'Sign In' }).click();
  // On success the header shows a username dropdown (#username).
  await expect(page.locator('#username')).toBeVisible();
}

/**
 * Authenticate directly against the API. Returns the Playwright APIResponse
 * so callers can inspect status/cookies.
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {{email:string, password:string}} user
 */
async function loginViaApi(request, user) {
  const res = await request.post(`${BACKEND_URL}/api/users/auth`, {
    data: { email: user.email, password: user.password },
  });
  return res;
}

/**
 * Read the current jwt cookie value from the browser context (or null).
 * @param {import('@playwright/test').BrowserContext} context
 */
async function getJwtCookie(context) {
  const cookies = await context.cookies();
  return cookies.find((c) => c.name === JWT_COOKIE) || null;
}

module.exports = {
  loginViaUI,
  loginViaApi,
  getJwtCookie,
  JWT_COOKIE,
  USERINFO_KEY,
};
