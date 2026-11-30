// @ts-check
/**
 * 01 — Authentication & registration workflow + form-validation negatives.
 *
 * Covers (brief requirements): user registration, authentication, and
 * FORM VALIDATION ERROR handling. These are the positive baselines plus the
 * negative cases produced by probing the client-side form rules.
 */
const { test, expect } = require('@playwright/test');
const { SEEDED, uniqueEmail, DEFAULT_PASSWORD } = require('../helpers/testData');
const { loginViaUI } = require('../helpers/authHelpers');

test.describe('Authentication & Registration', () => {
  // ---------- Positive / happy path ----------

  test('TC-01 register a brand-new user and land logged-in', async ({ page }) => {
    const email = uniqueEmail('reg');
    await page.goto('/register');
    await page.getByPlaceholder('Enter name').fill('New Tester');
    await page.getByPlaceholder('Enter email').fill(email);
    await page.getByPlaceholder('Enter password').fill(DEFAULT_PASSWORD);
    await page.getByPlaceholder('Confirm password').fill(DEFAULT_PASSWORD);
    await page.getByRole('button', { name: 'Register' }).click();

    // Successful registration auto-authenticates: header shows the name.
    await expect(page.locator('#username')).toContainText('New Tester');
  });

  test('TC-02 login with seeded credentials', async ({ page }) => {
    await loginViaUI(page, SEEDED.john);
    await expect(page.locator('#username')).toContainText('John Doe');
  });

  test('TC-03 logout clears the session UI', async ({ page }) => {
    await loginViaUI(page, SEEDED.john);
    await page.locator('#username').click();
    await page.getByText('Logout', { exact: true }).click();
    // After logout the "Sign In" link returns to the header.
    await expect(page.getByRole('link', { name: 'Sign In' })).toBeVisible();
  });

  // ---------- Negative: form-validation errors ----------

  test('TC-04 registration rejects mismatched passwords (client validation)', async ({ page }) => {
    await page.goto('/register');
    await page.getByPlaceholder('Enter name').fill('Mismatch User');
    await page.getByPlaceholder('Enter email').fill(uniqueEmail('mismatch'));
    await page.getByPlaceholder('Enter password').fill('123456');
    await page.getByPlaceholder('Confirm password').fill('999999');
    await page.getByRole('button', { name: 'Register' }).click();

    // react-toastify surfaces the client-side validation error.
    await expect(page.getByText('Passwords do not match')).toBeVisible();
    // User must NOT be logged in.
    await expect(page.locator('#username')).toHaveCount(0);
  });

  test('TC-05 registration rejects a duplicate e-mail (server validation)', async ({ page }) => {
    await page.goto('/register');
    await page.getByPlaceholder('Enter name').fill('Dup User');
    await page.getByPlaceholder('Enter email').fill(SEEDED.john.email); // already exists
    await page.getByPlaceholder('Enter password').fill(DEFAULT_PASSWORD);
    await page.getByPlaceholder('Confirm password').fill(DEFAULT_PASSWORD);
    await page.getByRole('button', { name: 'Register' }).click();

    await expect(page.getByText('User already exists')).toBeVisible();
  });

  test('TC-06 login rejects a wrong password', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder('Enter email').fill(SEEDED.john.email);
    await page.getByPlaceholder('Enter password').fill('wrong-password');
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page.getByText('Invalid email or password')).toBeVisible();
    await expect(page.locator('#username')).toHaveCount(0);
  });

  test('TC-07 empty login form is rejected (no client-side required check)', async ({ page }) => {
    await page.goto('/login');
    // FINDING (BR-06): the inputs have no `required` attribute, so the empty
    // form is sent to the server, which rejects it. We assert the safe outcome.
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page.getByText('Invalid email or password')).toBeVisible();
    await expect(page.locator('#username')).toHaveCount(0);
  });

  test('TC-08 login rejects a malformed e-mail format (type=email)', async ({ page }) => {
    await page.goto('/login');
    await page.getByPlaceholder('Enter email').fill('not-an-email');
    await page.getByPlaceholder('Enter password').fill(DEFAULT_PASSWORD);
    await page.getByRole('button', { name: 'Sign In' }).click();

    const emailInput = page.getByPlaceholder('Enter email');
    const typeMismatch = await emailInput.evaluate(
      (el) => /** @type {HTMLInputElement} */ (el).validity.typeMismatch === true
    );
    expect(typeMismatch).toBeTruthy();
  });
});
