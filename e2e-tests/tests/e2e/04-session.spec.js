// @ts-check
/**
 * 04 — UNAUTHORIZED ACCESS via the SESSION-DATA-BASED testing technique.
 *
 * ProShop v2 keeps session state in two places:
 *   - server trust:  the HTTP-only "jwt" cookie (verified by authMiddleware)
 *   - client trust:  the "userInfo" object in localStorage (read by the
 *                    PrivateRoute / AdminRoute guards)
 *
 * The frontend also has a defence of its own: apiSlice.js intercepts ANY 401
 * response and dispatches logout(), which clears localStorage, so the route
 * guards then send the user to /login.
 *
 * By manipulating each piece independently we generate edge cases that the
 * normal UI can never produce:
 *   TC-15  delete the jwt cookie  -> server rejects (401) and the client logs
 *          the user out (session expiry is detected)
 *   TC-16  corrupt the jwt cookie -> forged token is rejected (401)
 *   TC-17  forge an admin userInfo in localStorage -> the client guard lets the
 *          admin route start, but the server returns 401, the client logs out,
 *          and no admin data is shown (defence-in-depth check)
 */
const { test, expect } = require('@playwright/test');
const { SEEDED, FRONTEND_URL } = require('../helpers/testData');
const { loginViaUI, getJwtCookie } = require('../helpers/authHelpers');

test.describe('Session-data manipulation', () => {
  test('TC-15 deleting the jwt cookie invalidates the session (expiry is detected)', async ({ page, context }) => {
    await loginViaUI(page, SEEDED.john);

    // Sanity: a protected API call works while the cookie is present.
    let res = await page.request.get('/api/orders/mine');
    expect(res.ok()).toBeTruthy();

    // Simulate the session cookie expiring / being dropped, while the client
    // still believes it is logged in (userInfo stays in localStorage).
    await context.clearCookies();
    const jwt = await getJwtCookie(context);
    expect(jwt).toBeNull();

    // The server must now reject the same request.
    res = await page.request.get('/api/orders/mine');
    expect(res.status()).toBe(401);

    // Opening a protected page triggers a protected request; the 401 makes the
    // client log the user out and redirect to the login page.
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.locator('#username')).toHaveCount(0);
    const userInfo = await page.evaluate(() => localStorage.getItem('userInfo'));
    expect(userInfo).toBeNull();
  });

  test('TC-16 a corrupted jwt cookie is rejected with 401', async ({ page, context }) => {
    await loginViaUI(page, SEEDED.john);

    // Overwrite the real token with a tampered value.
    await context.clearCookies();
    await context.addCookies([
      {
        name: 'jwt',
        value: 'tampered.invalid.token',
        url: FRONTEND_URL,
        httpOnly: true,
        sameSite: 'Strict',
      },
    ]);

    const res = await page.request.get('/api/users/profile');
    expect(res.status()).toBe(401);
    const body = await res.json();
    // authMiddleware throws "Not authorized, token failed" on a bad token.
    expect(body.message).toContain('Not authorized');
  });

  test('TC-17 a forged admin userInfo in localStorage exposes no admin data', async ({ page }) => {
    // Visit the app first so localStorage is same-origin.
    await page.goto('/');

    // Inject a forged admin identity — no real login, no valid cookie.
    await page.evaluate(() => {
      localStorage.setItem(
        'userInfo',
        JSON.stringify({ _id: 'fake', name: 'Hacker', email: 'h@x.com', isAdmin: true })
      );
    });

    // The server protects the admin API regardless of client state.
    const res = await page.request.get('/api/users');
    expect(res.status()).toBe(401);

    // The client-side AdminRoute trusts localStorage, so the admin route starts
    // to render; its data request gets 401, the client logs out, clears the
    // forged identity and redirects to /login. No user table is ever shown.
    await page.goto('/admin/userlist');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: 'Users', exact: true })).toHaveCount(0);
    const userInfo = await page.evaluate(() => localStorage.getItem('userInfo'));
    expect(userInfo).toBeNull();
  });
});
