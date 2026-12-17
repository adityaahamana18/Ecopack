import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { after, before, test } from 'node:test';
import app from '../src/app.js';
import RevokedToken from '../src/models/RevokedToken.js';
import User from '../src/models/User.js';
import { loginCustomer, registerCustomer } from '../src/services/auth.service.js';

const testSecret = 'ecopack-test-jwt-secret-with-more-than-32-characters';
const previousSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = testSecret;

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });

  if (previousSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = previousSecret;
  }
});

function makeUser(id, role = 'customer') {
  return {
    _id: { toString: () => id },
    name: 'Test User',
    email: `${id}@example.com`,
    businessName: 'Test Business',
    businessType: 'Cafe',
    phone: '',
    role,
  };
}

test('registration hashes passwords and ignores a requested admin role', async (context) => {
  let createdUser;
  context.mock.method(User, 'exists', async () => null);
  context.mock.method(User, 'create', async (fields) => {
    createdUser = { ...fields, _id: { toString: () => 'customer-1' } };
    return createdUser;
  });

  const result = await registerCustomer({
    name: 'Test User',
    email: '  CUSTOMER@EXAMPLE.COM ',
    password: 'correct horse battery',
    businessName: 'Test Business',
    businessType: 'Cafe',
    role: 'admin',
  });

  assert.equal(createdUser.role, 'customer');
  assert.equal(createdUser.email, 'customer@example.com');
  assert.notEqual(createdUser.passwordHash, 'correct horse battery');
  assert.equal(await bcrypt.compare('correct horse battery', createdUser.passwordHash), true);
  assert.equal(result.user.role, 'customer');
  assert.equal(jwt.verify(result.token, testSecret).sub, 'customer-1');
});

test('registration rejects malformed phone values', async (context) => {
  context.mock.method(User, 'exists', async () => null);
  context.mock.method(User, 'create', async () => {
    throw new Error('Invalid phone value should not reach persistence.');
  });

  await assert.rejects(
    registerCustomer({
      name: 'Test User',
      email: 'customer@example.com',
      password: 'correct horse battery',
      businessName: 'Test Business',
      businessType: 'Cafe',
      phone: 1234567890,
    }),
    (error) => error.statusCode === 400,
  );
});

test('login returns a token for the correct password and rejects an incorrect one', async (context) => {
  const passwordHash = await bcrypt.hash('correct horse battery', 4);
  context.mock.method(User, 'findOne', () => ({
    select: async () => ({
      ...makeUser('customer-2'),
      passwordHash,
    }),
  }));

  await assert.rejects(
    loginCustomer({ email: 'customer-2@example.com', password: 'not-the-password' }),
    (error) => error.statusCode === 401,
  );

  const result = await loginCustomer({
    email: 'customer-2@example.com',
    password: 'correct horse battery',
  });
  assert.equal(result.user.id, 'customer-2');
  assert.equal(jwt.verify(result.token, testSecret).sub, 'customer-2');
});

test('admin access is role-protected and logout revokes the bearer token', async (context) => {
  const users = new Map([
    ['customer-3', makeUser('customer-3')],
    ['admin-1', makeUser('admin-1', 'admin')],
  ]);
  const revokedHashes = new Set();

  context.mock.method(User, 'findById', (id) => ({
    select: async () => users.get(id) || null,
  }));
  context.mock.method(RevokedToken, 'exists', async ({ tokenHash }) => (
    revokedHashes.has(tokenHash) ? { _id: 'revoked' } : null
  ));
  context.mock.method(RevokedToken, 'updateOne', async ({ tokenHash }) => {
    revokedHashes.add(tokenHash);
    return { acknowledged: true };
  });

  const customerToken = jwt.sign({ sub: 'customer-3' }, testSecret, { expiresIn: '1h' });
  const adminToken = jwt.sign({ sub: 'admin-1' }, testSecret, { expiresIn: '1h' });

  const unauthorized = await fetch(`${baseUrl}/api/auth/me`);
  assert.equal(unauthorized.status, 401);

  const customerAccess = await fetch(`${baseUrl}/api/admin/access`, {
    headers: { Authorization: `Bearer ${customerToken}` },
  });
  assert.equal(customerAccess.status, 403);

  const profile = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${customerToken}` },
  });
  const profileBody = await profile.json();
  assert.equal(profile.status, 200);
  assert.equal(profileBody.user.role, 'customer');

  const adminAccess = await fetch(`${baseUrl}/api/admin/access`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(adminAccess.status, 200);

  const logout = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${customerToken}` },
  });
  assert.equal(logout.status, 200);

  const revokedProfile = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${customerToken}` },
  });
  assert.equal(revokedProfile.status, 401);
});
