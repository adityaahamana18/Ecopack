import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { after, before, test } from 'node:test';
import app from '../src/app.js';
import Order from '../src/models/Order.js';
import Product from '../src/models/Product.js';
import RevokedToken from '../src/models/RevokedToken.js';
import User from '../src/models/User.js';

const testSecret = 'ecopack-admin-test-jwt-secret-over-32-characters';
const previousSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = testSecret;
const adminId = '68b000000000000000000001';
const customerId = '68b000000000000000000002';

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

function makeToken(id) {
  return jwt.sign({ sub: id }, testSecret, { expiresIn: '1h' });
}

function mockAuthentication(context, role = 'admin') {
  const id = role === 'admin' ? adminId : customerId;
  const user = {
    _id: { toString: () => id },
    name: 'Test User',
    email: `${role}@example.com`,
    businessName: 'Test Business',
    businessType: 'Cafe',
    role,
  };
  context.mock.method(User, 'findById', () => ({
    select: async () => user,
  }));
  context.mock.method(RevokedToken, 'exists', async () => null);
  return makeToken(id);
}

test('admin endpoints reject customer access and allow only an administrator', async (context) => {
  const users = new Map([
    [adminId, {
      _id: { toString: () => adminId },
      name: 'Admin User',
      email: 'admin@example.com',
      businessName: 'Test Business',
      businessType: 'Cafe',
      role: 'admin',
    }],
    [customerId, {
      _id: { toString: () => customerId },
      name: 'Customer User',
      email: 'customer@example.com',
      businessName: 'Test Business',
      businessType: 'Cafe',
      role: 'customer',
    }],
  ]);
  context.mock.method(User, 'findById', (id) => ({
    select: async () => users.get(id),
  }));
  context.mock.method(RevokedToken, 'exists', async () => null);

  const customerToken = makeToken(customerId);
  const customerResponse = await fetch(`${baseUrl}/api/admin/dashboard`, {
    headers: { Authorization: `Bearer ${customerToken}` },
  });
  assert.equal(customerResponse.status, 403);

  const adminToken = makeToken(adminId);
  context.mock.method(Product, 'find', () => ({
    sort() {
      return this;
    },
    lean: async () => [],
  }));
  const adminResponse = await fetch(`${baseUrl}/api/admin/inventory`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const body = await adminResponse.json();
  assert.equal(adminResponse.status, 200);
  assert.equal(body.lowStockThreshold, 100);
  assert.deepEqual(body.data, []);
});

test('admin order status changes enforce allowed transitions', async (context) => {
  const token = mockAuthentication(context);
  const order = { orderNumber: 'ECP-20261217-ABCD1234', status: 'Pending' };
  context.mock.method(Order, 'findOne', () => ({
    lean: async () => order,
  }));
  const update = context.mock.method(Order, 'findOneAndUpdate', async (filter, changes) => ({
    ...order,
    status: changes.$set.status,
  }));

  const invalid = await fetch(`${baseUrl}/api/admin/orders/${order.orderNumber}/status`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status: 'Shipped' }),
  });
  assert.equal(invalid.status, 409);
  assert.equal(update.mock.callCount(), 0);

  const valid = await fetch(`${baseUrl}/api/admin/orders/${order.orderNumber}/status`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status: 'Confirmed' }),
  });
  assert.equal(valid.status, 200);
  assert.equal((await valid.json()).data.status, 'Confirmed');
  assert.deepEqual(update.mock.calls[0].arguments[0], {
    orderNumber: order.orderNumber,
    status: 'Pending',
  });
});

test('inventory accepts a zero alert threshold and excludes demonstration stock from alerts', async (context) => {
  const token = mockAuthentication(context);
  context.mock.method(Product, 'find', () => ({
    sort() {
      return this;
    },
    lean: async () => [
      { _id: 'product-1', availableStock: 0, isDemoData: false },
      { _id: 'product-2', availableStock: 0, isDemoData: true },
    ],
  }));
  const response = await fetch(`${baseUrl}/api/admin/inventory?lowStockThreshold=0`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.lowStockThreshold, 0);
  assert.equal(body.lowStockCount, 1);
  assert.equal(body.data[0].lowStock, true);
  assert.equal(body.data[1].lowStock, false);
});
