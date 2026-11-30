// @ts-check
/**
 * Shared test data for the ProShop v2 test suite.
 *
 * The seeded accounts below are created by ProShop's own seeder
 * (`npm run data:import`, source: backend/data/users.js). Password for all
 * seeded accounts is "123456".
 */

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

const SEEDED = {
  admin: { name: 'Admin User', email: 'admin@email.com', password: '123456' },
  john: { name: 'John Doe', email: 'john@email.com', password: '123456' },
  jane: { name: 'Jane Doe', email: 'jane@email.com', password: '123456' },
};

// Shipping address used by the checkout workflow.
const SHIPPING = {
  address: '26/C Electronics City',
  city: 'Bangalore',
  postalCode: '560100',
  country: 'India',
};

/**
 * Generate a unique e-mail so repeated registration runs never collide,
 * even across multiple test executions against the same database.
 */
function uniqueEmail(prefix = 'tester') {
  const stamp = Date.now() + '_' + Math.floor(Math.random() * 1e6);
  return `${prefix}_${stamp}@example.com`;
}

module.exports = {
  BACKEND_URL,
  FRONTEND_URL,
  SEEDED,
  SHIPPING,
  uniqueEmail,
  DEFAULT_PASSWORD: '123456',
};
