// @ts-check
/**
 * 05 — NETWORK FAILURE handling (edge cases).
 *
 * Playwright's request interception (page.route) lets us inject failures that
 * are almost impossible to reproduce by hand: a dropped connection mid-request,
 * or a 5xx from the API. We assert the app degrades gracefully — it shows an
 * error message and never leaves the user on a broken/half-committed screen.
 *
 *   TC-18  catalogue request aborted        -> home shows an error, not a blank page
 *   TC-19  login request aborted            -> login fails safely (still logged out)
 *   TC-20  order submission returns 500      -> order NOT placed, error shown
 *   TC-21  "my orders" request aborted       -> profile shows an error panel
 */
const { test, expect } = require('@playwright/test');
const { SEEDED } = require('../helpers/testData');
const { loginViaUI } = require('../helpers/authHelpers');

test.describe('Network-failure resilience', () => {
  test('TC-18 aborted product request shows an error on the home page', async ({ page }) => {
    await page.route('**/api/products*', (route) => route.abort());
    await page.goto('/');
    // HomeScreen renders <Message variant="danger"> (Bootstrap .alert-danger) on error.
    await expect(page.locator('.alert-danger')).toBeVisible();
  });

  test('TC-19 aborted login request fails safely', async ({ page }) => {
    await page.route('**/api/users/auth', (route) => route.abort());
    await page.goto('/login');
    await page.getByPlaceholder('Enter email').fill(SEEDED.john.email);
    await page.getByPlaceholder('Enter password').fill(SEEDED.john.password);
    await page.getByRole('button', { name: 'Sign In' }).click();

    // The user must remain logged out and be told something went wrong.
    await expect(page.locator('#username')).toHaveCount(0);
    await expect(page.locator('.Toastify__toast')).toBeVisible();
  });

  test('TC-20 server error on place-order leaves no order and shows an error', async ({ page }) => {
    await loginViaUI(page, SEEDED.john);

    // Build a valid cart + checkout state up to the place-order screen.
    await page.goto('/');
    await page.locator('a[href^="/product/"]').first().click();
    await page.getByRole('button', { name: 'Add To Cart' }).click();
    await page.goto('/cart');
    await page.getByRole('button', { name: 'Proceed To Checkout' }).click();
    await page.getByPlaceholder('Enter address').fill('Test Addr');
    await page.getByPlaceholder('Enter city').fill('Bangalore');
    await page.getByPlaceholder('Enter postal code').fill('560100');
    await page.getByPlaceholder('Enter country').fill('India');
    await page.getByRole('button', { name: 'Continue' }).click(); // -> payment
    await page.getByRole('button', { name: 'Continue' }).click(); // -> placeorder
    await expect(page).toHaveURL(/\/placeorder$/);

    // Inject a 500 from the order API.
    await page.route('**/api/orders', (route) => {
      if (route.request().method() === 'POST') {
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Simulated server error' }),
        });
      }
      return route.continue();
    });

    await page.getByRole('button', { name: 'Place Order' }).click();

    // The error toast never appears (BR-07: toast.error receives the whole
    // error object). The screen does show the server's message inline,
    // and we are NOT redirected to an /order/:id page (no order created).
    await expect(page.locator('.alert-danger')).toContainText('Simulated server error');
    await expect(page).toHaveURL(/\/placeorder$/);
  });

  test('TC-21 aborted "my orders" request shows an error panel on profile', async ({ page }) => {
    await loginViaUI(page, SEEDED.john);
    await page.route('**/api/orders/mine', (route) => route.abort());
    await page.goto('/profile');
    await expect(page.getByRole('heading', { name: 'My Orders' })).toBeVisible();
    await expect(page.locator('.alert-danger')).toBeVisible();
  });

  
  /**
   * KNOWN BUG (BR-08): if the order request fails with NO response (network
   * drop), PlaceOrderScreen renders `error.data.message` while error.data is
   * undefined, so the page crashes instead of showing an error.
   * test.fail() marks this as an expected failure until the app is fixed.
   */
  test('TC-30 dropped connection on place-order is handled gracefully', async ({ page }) => {
    test.fail();
    await loginViaUI(page, SEEDED.john);
    await page.goto('/');
    await page.locator('a[href^="/product/"]').first().click();
    await page.getByRole('button', { name: 'Add To Cart' }).click();
    await page.goto('/cart');
    await page.getByRole('button', { name: 'Proceed To Checkout' }).click();
    await page.getByPlaceholder('Enter address').fill('Test Addr');
    await page.getByPlaceholder('Enter city').fill('Bangalore');
    await page.getByPlaceholder('Enter postal code').fill('560100');
    await page.getByPlaceholder('Enter country').fill('India');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page).toHaveURL(/\/placeorder$/);

    await page.route('**/api/orders', (route) =>
      route.request().method() === 'POST' ? route.abort() : route.continue()
    );
    await page.getByRole('button', { name: 'Place Order' }).click();

    // Graceful handling = still on the page, button still there, error shown.
    await expect(page.getByRole('button', { name: 'Place Order' })).toBeVisible();
    await expect(page.locator('.alert-danger')).toBeVisible();
  });
});
