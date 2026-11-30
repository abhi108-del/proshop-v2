// @ts-check
/**
 * 06 — API-level tests (bypass the UI entirely).
 *
 * These use Playwright's APIRequestContext (the `request` fixture) to call the
 * Express API directly, which is the purest form of bypass testing and also
 * covers the API verification the brief allows Postman for — kept inside one
 * tool. They confirm the server enforces authentication/authorization on its
 * own, independent of the React guards.
 *
 * All requests go straight to the backend (BACKEND_URL), not through the SPA.
 */
const { test, expect } = require('@playwright/test');
const { SEEDED, BACKEND_URL, uniqueEmail, DEFAULT_PASSWORD } = require('../helpers/testData');
const { loginViaApi } = require('../helpers/authHelpers');

const api = (p) => `${BACKEND_URL}${p}`;

test.describe('API — public endpoints', () => {
  test('TC-22 GET /api/products is public and returns a product list', async ({ request }) => {
    const res = await request.get(api('/api/products'));
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    // ProShop returns { products, page, pages }.
    expect(Array.isArray(body.products)).toBeTruthy();
  });
});

test.describe('API — protected endpoints reject anonymous callers (401)', () => {
  const PROTECTED_GETS = ['/api/users/profile', '/api/orders/mine', '/api/users'];

  for (const path of PROTECTED_GETS) {
    test(`TC-23 GET ${path} without a token -> 401`, async ({ request }) => {
      const res = await request.get(api(path));
      expect(res.status()).toBe(401);
    });
  }

  test('TC-24 POST /api/orders without a token -> 401', async ({ request }) => {
    const res = await request.post(api('/api/orders'), { data: {} });
    expect(res.status()).toBe(401);
  });

  test('TC-25 POST /api/products (admin) without a token -> 401', async ({ request }) => {
    const res = await request.post(api('/api/products'), { data: {} });
    expect(res.status()).toBe(401);
  });
});

test.describe('API — authorization (role) enforcement', () => {
  test('TC-26 non-admin is blocked from the admin user list', async ({ request }) => {
    const login = await loginViaApi(request, SEEDED.john); // customer
    expect(login.ok()).toBeTruthy();

    // The jwt cookie from login is reused automatically by this request context.
    const res = await request.get(api('/api/users'));
    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body.message).toContain('admin');
  });

  test('TC-27 admin can read the user list', async ({ request }) => {
    const login = await loginViaApi(request, SEEDED.admin);
    expect(login.ok()).toBeTruthy();

    const res = await request.get(api('/api/users'));
    expect(res.ok()).toBeTruthy();
    const users = await res.json();
    expect(Array.isArray(users)).toBeTruthy();
    expect(users.length).toBeGreaterThanOrEqual(3); // at least the seeded accounts
  });
});

test.describe('API — input validation observations', () => {
  test('TC-28 wrong credentials return 401 with a clear message', async ({ request }) => {
    const res = await loginViaApi(request, { email: SEEDED.john.email, password: 'nope' });
    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body.message).toBe('Invalid email or password');
  });

  /**
   * FINDING (see bug report BR-02): the "confirm password" check exists only in
   * the React form. Registering straight through the API with no confirmation
   * field still succeeds, which is why this test EXPECTS 201. It documents that
   * this validation is client-side only.
   */
  test('TC-29 API registration succeeds without any confirm-password field', async ({ request }) => {
    const res = await request.post(api('/api/users'), {
      data: { name: 'Direct API User', email: uniqueEmail('api'), password: DEFAULT_PASSWORD },
    });
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body).toHaveProperty('_id');
    expect(body.isAdmin).toBe(false);
  });
});
