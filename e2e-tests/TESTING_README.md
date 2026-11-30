# ProShop v2 — End-to-End Test Suite (CSE731 Software Testing)

Automated end-to-end functional tests for the **ProShop v2** MERN e-commerce
application, written with **Playwright**. The suite covers the critical user
workflow plus negative/edge cases for **network failures**, **unauthorized
access**, and **form-validation errors**, generated with two client-side
techniques: **bypass testing** and **session-data-based testing**.

> Application under test: `https://github.com/bradtraversy/proshop-v2`
> (reused as an open-source MERN app, as permitted by the project brief).

---

## 1. Prerequisites

- **Node.js** ≥ 18
- **MongoDB** — either a local `mongod` or a free MongoDB Atlas cluster
- Git

---

## 2. Set up the application under test

```bash
# 1. Clone the app
git clone https://github.com/bradtraversy/proshop-v2.git
cd proshop-v2

# 2. Install dependencies (root = backend, then frontend)
npm install
cd frontend && npm install && cd ..

# 3. Configure environment: create a .env file in the repo root
#    (copy from .env.example) with at least:
#      NODE_ENV=development
#      PORT=5000
#      MONGO_URI=<your mongodb connection string>
#      JWT_SECRET=abc123
#      PAYPAL_CLIENT_ID=sb            # "sb" works for local sandbox
#      PAGINATION_LIMIT=8

# 3b. Create frontend/.env containing the single line below. Without it,
#     the CRA dev server can crash with
#     "options.allowedHosts[0] should be a non-empty string"
#     (a known react-scripts 5 + proxy issue on some networks):
#       DANGEROUSLY_DISABLE_HOST_CHECK=true

# 4. Seed the database with sample products + users
npm run data:import

# 5. Start both servers (frontend :3000, backend :5000)
npm run dev
```

**Seeded accounts** (password `123456` for all), created by the seeder:

| Role     | Email            |
|----------|------------------|
| Admin    | admin@email.com  |
| Customer | john@email.com   |
| Customer | jane@email.com   |

Leave the app running while the tests execute.

---

## 3. Set up and run the tests

The test project lives in the `e2e-tests/` folder of the repository (kept
separate so its `package.json` does not clash with the app's). In a
**separate terminal**:

```bash
cd e2e-tests
```

Then:

```bash
# Install the test runner + browsers
npm install
npx playwright install        # downloads Chromium, Firefox, WebKit

# (optional) point the suite at non-default hosts
cp .env.test.example .env     # edit if your ports differ

# Run everything across all three browsers
npm test

# Useful variants
npm run test:chromium         # single browser (fastest)
npm run test:e2e              # only UI/E2E specs
npm run test:api              # only API-level specs
npm run test:headed           # watch it drive a real browser
npm run report                # open the HTML report after a run
```

Artifacts after a run:
- `playwright-report/` — rich HTML report (screenshots + video on failure)
- `test-results/results.json` — machine-readable results for the summary table

---

## 4. What is covered

| Spec file | Area | Technique |
|-----------|------|-----------|
| `tests/e2e/01-auth.spec.js` | Register / login / logout, form-validation errors | form validation |
| `tests/e2e/02-workflow.spec.js` | Critical purchase workflow + profile update (DB writes) | happy path |
| `tests/e2e/03-authorization-bypass.spec.js` | Unauthorized access to protected/admin pages | **bypass** |
| `tests/e2e/04-session.spec.js` | Session expiry, token tampering, forged localStorage | **session-data** |
| `tests/e2e/05-network.spec.js` | Aborted/5xx API requests | network failure |
| `tests/api/06-api-bypass.spec.js` | Direct API auth/role enforcement | **bypass** (API) |

Total: **29 test cases**, each run on **Chromium, Firefox and WebKit**.

---

## 5. Notes & troubleshooting

- The suite runs **serially** (`workers: 1`) because some tests create orders /
  update profiles; serial execution keeps data-mutating tests deterministic.
- Registration tests use **unique e-mails** (timestamped), so re-running the
  suite never collides on "User already exists".
- If every test fails instantly, the app is probably not running — confirm
  `http://localhost:3000` loads in a browser and the DB was seeded.
- `TC-29` intentionally **expects** a successful API registration without a
  confirm-password field; that is a documented finding, not a bug in the test
  (see bug report BR-02 in the project report).
