// @ts-check
/**
 * 02 — Critical end-to-end purchase workflow (happy path).
 *
 * This is the "critical workflow across the web application" required by the
 * brief. It exercises authentication + a database-mutating action (order
 * creation) + read-back verification:
 *
 *   login -> open product -> add to cart -> shipping -> payment ->
 *   place order (DB INSERT into orders) -> order confirmation page ->
 *   order visible in "My Orders" -> order returned by GET /api/orders/mine
 *
 * The final API read-back proves the record actually persisted in MongoDB
 * rather than only changing client state.
 */
const { test, expect } = require('@playwright/test');
const { SEEDED, SHIPPING } = require('../helpers/testData');
const { loginViaUI } = require('../helpers/authHelpers');

test.describe('Critical purchase workflow', () => {
  test('TC-09 complete purchase: cart -> checkout -> order persisted', async ({ page }) => {
    // 1) Authenticate as a seeded customer.
    await loginViaUI(page, SEEDED.john);

    // 2) Open the first product from the catalogue and add it to the cart.
    await page.goto('/');
    await page.locator('a[href^="/product/"]').first().click();
    await expect(page.getByRole('button', { name: 'Add To Cart' })).toBeVisible();
    await page.getByRole('button', { name: 'Add To Cart' }).click();

    // 3) Go to the cart and proceed to checkout.
    await page.goto('/cart');
    await page.getByRole('button', { name: 'Proceed To Checkout' }).click();

    // 4) Shipping details (already authenticated, so we land on /shipping).
    await expect(page).toHaveURL(/\/shipping$/);
    await page.getByPlaceholder('Enter address').fill(SHIPPING.address);
    await page.getByPlaceholder('Enter city').fill(SHIPPING.city);
    await page.getByPlaceholder('Enter postal code').fill(SHIPPING.postalCode);
    await page.getByPlaceholder('Enter country').fill(SHIPPING.country);
    await page.getByRole('button', { name: 'Continue' }).click();

    // 5) Payment method (PayPal is preselected) -> continue.
    await expect(page).toHaveURL(/\/payment$/);
    await page.getByRole('button', { name: 'Continue' }).click();

    // 6) Place order -> this triggers POST /api/orders (DB write).
    await expect(page).toHaveURL(/\/placeorder$/);
    await page.getByRole('button', { name: 'Place Order' }).click();

    // 7) We are redirected to the order confirmation page /order/:id.
    await expect(page).toHaveURL(/\/order\/[a-f0-9]{24}$/);
    const orderUrl = page.url();
    const orderId = orderUrl.split('/order/')[1];
    await expect(page.getByRole('heading', { name: new RegExp(`Order ${orderId}`) })).toBeVisible();

    // 8) The order now appears in the customer's "My Orders" list (UI read-back).
    await page.goto('/profile');
    await expect(page.getByRole('heading', { name: 'My Orders' })).toBeVisible();
    await expect(page.getByText(orderId)).toBeVisible();

    // 9) Persistence proof: GET /api/orders/mine (uses the browser's jwt cookie)
    //    must include the new order id.
    const res = await page.request.get('/api/orders/mine');
    expect(res.ok()).toBeTruthy();
    const myOrders = await res.json();
    const ids = myOrders.map((o) => o._id);
    expect(ids).toContain(orderId);
  });

  test('TC-10 profile update persists the changed name (DB UPDATE)', async ({ page }) => {
    await loginViaUI(page, SEEDED.jane);
    await page.goto('/profile');

    const newName = 'Jane Doe ' + Date.now().toString().slice(-4);
    await page.getByPlaceholder('Enter name').fill(newName);
    await page.getByRole('button', { name: 'Update' }).click();
    // Wait until the app confirms the save before reading it back.
    await expect(page.getByText('Profile updated successfully')).toBeVisible();

    // Read the profile back from the API to confirm the DB was updated.
    const res = await page.request.get('/api/users/profile');
    expect(res.ok()).toBeTruthy();
    const profile = await res.json();
    expect(profile.name).toBe(newName);

    // Restore the seeded name so the suite is re-runnable.
    await page.getByPlaceholder('Enter name').fill(SEEDED.jane.name);
    await page.getByRole('button', { name: 'Update' }).click();
    await expect(page.getByText('Profile updated successfully').last()).toBeVisible();
  });
});
