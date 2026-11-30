# CSE731 Software Testing — E2E Testing of ProShop v2

End-to-end functional testing of **ProShop v2**, an open-source MERN e-commerce
application, using **Playwright**.

| | |
|---|---|
| **Team** | Abhiram Mopuri (IMT2023108) · Rishik Patha (IMT2023074) |
| **Course** | CSE731 Software Testing |
| **Report** | [`report/IMT2023108_IMT2023074.pdf`](report/IMT2023108_IMT2023074.pdf) |
| **Application under test** | [bradtraversy/proshop-v2](https://github.com/bradtraversy/proshop-v2) (forked; app code unchanged apart from `nodemon.json`) |

## Results at a glance

| | |
|---|---|
| Test cases | 30 (39 checks per browser) |
| Browsers | Chromium, Firefox, WebKit |
| Final run | **117 / 117 checks passed**, 0 flaky |
| Techniques | Bypass testing, session-data-based testing, network interception |
| Findings | 7 confirmed (1 Medium, 4 Low, 1 Trivial, 1 Observation), 1 withdrawn |

The most significant finding, **BR-08**: if the network drops while placing an
order, the checkout page crashes with *"Unexpected Application Error! Cannot read
properties of undefined (reading 'message')"* (`PlaceOrderScreen.jsx:134`).
It is captured by test TC-30, marked `test.fail()` as a known bug.

## What is tested

| Spec file | Area | Technique | Tests |
|---|---|---|---|
| `e2e-tests/tests/e2e/01-auth.spec.js` | Registration, login, logout, form validation | Positive + form validation | TC-01 – TC-08 |
| `e2e-tests/tests/e2e/02-workflow.spec.js` | Purchase workflow, profile update (DB writes) | Positive | TC-09, TC-10 |
| `e2e-tests/tests/e2e/03-authorization-bypass.spec.js` | Direct access to protected and admin pages | Bypass | TC-11 – TC-14 |
| `e2e-tests/tests/e2e/04-session.spec.js` | Deleted / corrupted cookie, forged `localStorage` | Session-data | TC-15 – TC-17 |
| `e2e-tests/tests/e2e/05-network.spec.js` | Aborted and failing API requests | Network failure | TC-18 – TC-21, TC-30 |
| `e2e-tests/tests/api/06-api-bypass.spec.js` | API authentication and role checks | Bypass (API) | TC-22 – TC-29 |

## Repository layout

```
backend/  frontend/     ProShop v2 application (under test)
e2e-tests/              Playwright test project (config, helpers, specs)
report/                 Final report PDF and evidence screenshots
nodemon.json            Stops test artifacts from restarting the backend
```

## How to run

**Prerequisites:** Node.js 20 or 22, and a MongoDB database (local or a free MongoDB Atlas cluster).

### 1. Run the application

```bash
npm install
cd frontend && npm install && cd ..
```

Create `.env` in the repository root:

```
NODE_ENV=development
PORT=5000
MONGO_URI=<your MongoDB connection string>
JWT_SECRET=<any secret string>
PAYPAL_CLIENT_ID=sb
PAYPAL_APP_SECRET=
PAYPAL_API_URL=https://api-m.sandbox.paypal.com
PAGINATION_LIMIT=8
```

Create `frontend/.env` with this single line (avoids a known react-scripts
`allowedHosts` start-up error on some networks):

```
DANGEROUSLY_DISABLE_HOST_CHECK=true
```

Seed the database and start the app (frontend on :3000, backend on :5000):

```bash
npm run data:import
npm run dev
```

Seeded logins (password `123456`): `admin@email.com`, `john@email.com`, `jane@email.com`.

### 2. Run the tests (second terminal, app still running)

```bash
cd e2e-tests
npm install
npx playwright install
npm test               # all tests on Chromium, Firefox and WebKit
npm run report         # open the HTML report
```

More options and troubleshooting: [`e2e-tests/TESTING_README.md`](e2e-tests/TESTING_README.md).

## Credits

The application under test is **ProShop v2** by Brad Traversy
([original repository](https://github.com/bradtraversy/proshop-v2)).
All test code, the report and the findings are our own work for CSE731.
