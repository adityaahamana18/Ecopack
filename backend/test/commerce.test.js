import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { after, before, test } from 'node:test';
import app from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import Order from '../src/models/Order.js';
import Product from '../src/models/Product.js';
import Quotation from '../src/models/Quotation.js';
import RevokedToken from '../src/models/RevokedToken.js';
import User from '../src/models/User.js';

const testSecret = 'ecopack-commerce-test-jwt-secret-over-32-characters';
const previousSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = testSecret;

const customerId = '68a000000000000000000001';
const productId = '68a000000000000000000002';
const customer = {
  _id: { toString: () => customerId },
  name: 'Test Customer',
  email: 'customer@example.com',
  businessName: 'Test Cafe',
  businessType: 'Cafe',
  phone: '9876543210',
  role: 'customer',
};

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

function makeToken(id = customerId) {
  return jwt.sign({ sub: id }, testSecret, { expiresIn: '1h' });
}

function makeProduct(overrides = {}) {
  return {
    _id: productId,
    name: 'Kraft Meal Box',
    slug: 'kraft-meal-box',
    category: 'Food Boxes',
    price: 3.25,
    minimumOrderQuantity: 100,
    availableStock: 250,
    isActive: true,
    isDemoData: false,
    ...overrides,
  };
}

function orderPayload(quantity = 200) {
  return {
    items: [{ productId, quantity, unitPrice: 0.01 }],
    deliveryAddress: {
      customerName: 'Test Customer',
      businessName: 'Test Cafe',
      phone: '9876543210',
      email: 'CUSTOMER@example.com',
      address: '12 Market Street',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560001',
    },
    notes: 'Call before delivery.',
  };
}

function mockAuthentication(context, role = 'customer') {
  const mockUser = role === 'customer' ? customer : { ...customer, role };
  context.mock.method(User, 'findById', () => ({
    select: async () => mockUser,
  }));
  context.mock.method(RevokedToken, 'exists', async () => null);
}

test('order endpoints reject requests without a customer token', async () => {
  const response = await fetch(`${baseUrl}/api/orders`, { method: 'POST' });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.success, false);
});

test('order request uses catalogue prices and stores a pending non-payment request', async (context) => {
  mockAuthentication(context);
  context.mock.method(Product, 'find', () => ({
    lean: async () => [makeProduct()],
  }));
  let createdOrder;
  context.mock.method(Order, 'create', async (fields) => {
    createdOrder = fields;
    return { ...fields, _id: 'order-1', createdAt: new Date('2026-12-17T12:00:00Z') };
  });

  const response = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${makeToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(orderPayload()),
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.success, true);
  assert.match(body.data.orderNumber, /^ECP-\d{8}-[A-F0-9]{16}$/);
  assert.equal(body.data.status, 'Pending');
  assert.equal(body.data.items[0].unitPrice, 3.25);
  assert.equal(body.data.items[0].lineTotal, 650);
  assert.equal(body.data.subtotal, 650);
  assert.equal(body.data.total, 650);
  assert.equal(body.data.deliveryAddress.email, 'customer@example.com');
  assert.match(body.message, /no payment was processed/i);
  assert.equal(createdOrder.userId, customer._id);
});

test('order request rejects below-MOQ and over-listed-stock quantities', async (context) => {
  mockAuthentication(context);
  const findProducts = context.mock.method(Product, 'find', () => ({
    lean: async () => [makeProduct({ availableStock: 150 })],
  }));

  const belowMinimum = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${makeToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(orderPayload(99)),
  });
  assert.equal(belowMinimum.status, 400);
  assert.match((await belowMinimum.json()).message, /minimum order/i);

  const overStock = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${makeToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(orderPayload(200)),
  });
  assert.equal(overStock.status, 409);
  assert.match((await overStock.json()).message, /listed stock/i);
  assert.equal(findProducts.mock.callCount(), 2);
});

test('order request validates delivery details and customer role', async (context) => {
  let currentRole = 'admin';
  context.mock.method(User, 'findById', () => ({
    select: async () => ({ ...customer, role: currentRole }),
  }));
  context.mock.method(RevokedToken, 'exists', async () => null);
  const forbidden = await fetch(`${baseUrl}/api/orders`, {
    headers: { Authorization: `Bearer ${makeToken()}` },
  });
  assert.equal(forbidden.status, 403);

  currentRole = 'customer';
  const invalidDelivery = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${makeToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...orderPayload(),
      deliveryAddress: { ...orderPayload().deliveryAddress, pinCode: '000000' },
    }),
  });
  assert.equal(invalidDelivery.status, 400);
});

test('customer quotation is saved without a price or stock promise', async (context) => {
  mockAuthentication(context);
  context.mock.method(Product, 'find', () => ({
    lean: async () => [makeProduct({ availableStock: 100, isDemoData: true })],
  }));
  let createdQuotation;
  context.mock.method(Quotation, 'create', async (fields) => {
    createdQuotation = fields;
    return { ...fields, _id: 'quotation-1' };
  });

  const response = await fetch(`${baseUrl}/api/quotations`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${makeToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      products: [{ productId, quantity: 500 }],
      customizationRequirements: 'Print our logo on the lid.',
      message: 'Please advise on sourcing for next month.',
    }),
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.data.status, 'Pending');
  assert.equal(body.data.requiredQuantity, 500);
  assert.match(body.data.quotationNumber, /^ECPQ-\d{8}-[A-F0-9]{16}$/);
  assert.equal('unitPrice' in body.data.products[0], false);
  assert.equal('unitPrice' in createdQuotation.products[0], false);
  assert.match(body.message, /no price or supplier commitment/i);
});

test('branding quotation stores a signature-checked logo and rejects mismatched image bytes', async (context) => {
  mockAuthentication(context);
  context.mock.method(Product, 'find', () => ({
    lean: async () => [makeProduct()],
  }));
  let createdQuotation;
  context.mock.method(Quotation, 'create', async (fields) => {
    createdQuotation = fields;
    return { ...fields, _id: 'branding-quotation-1' };
  });

  const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const branding = {
    productId,
    logoDataUrl: `data:image/png;base64,${pngSignature.toString('base64')}`,
    logoFileName: 'cafe logo.png',
    logoScale: 1.1,
    logoPositionX: 52,
    logoPositionY: 45,
  };
  const validResponse = await fetch(`${baseUrl}/api/quotations`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${makeToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      products: [{ productId, quantity: 150 }],
      customizationRequirements: 'Place logo near the centre.',
      branding,
    }),
  });
  const validBody = await validResponse.json();
  assert.equal(validResponse.status, 201);
  assert.equal(createdQuotation.branding.logoMimeType, 'image/png');
  assert.equal(createdQuotation.branding.logoFileName, 'cafe_logo.png');
  assert.equal(validBody.data.branding.logoDataUrl, branding.logoDataUrl);

  const invalidResponse = await fetch(`${baseUrl}/api/quotations`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${makeToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      products: [{ productId, quantity: 150 }],
      customizationRequirements: 'Place logo near the centre.',
      branding: {
        ...branding,
        logoDataUrl: `data:image/png;base64,${Buffer.from('not an image').toString('base64')}`,
      },
    }),
  });
  assert.equal(invalidResponse.status, 400);
  assert.match((await invalidResponse.json()).message, /does not match/i);
});

test('quotation request requires a message or customization and validates product identifiers', async (context) => {
  mockAuthentication(context);
  const findProducts = context.mock.method(Product, 'find', () => ({
    lean: async () => [makeProduct()],
  }));

  const missingMessage = await fetch(`${baseUrl}/api/quotations`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${makeToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ products: [{ productId, quantity: 100 }] }),
  });
  assert.equal(missingMessage.status, 400);
  assert.match((await missingMessage.json()).message, /message or describe/i);

  const invalidId = await fetch(`${baseUrl}/api/quotations`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${makeToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      products: [{ productId: 'not-an-object-id', quantity: 100 }],
      message: 'Please quote.',
    }),
  });
  assert.equal(invalidId.status, 400);
  assert.equal(findProducts.mock.callCount(), 1);
});

test('customer order lookup is scoped to the authenticated user', async (context) => {
  mockAuthentication(context);
  let lookupFilter;
  context.mock.method(Order, 'findOne', (filter) => {
    lookupFilter = filter;
    return { lean: async () => null };
  });

  const response = await fetch(`${baseUrl}/api/orders/ECP-20261217-ABCD1234`, {
    headers: { Authorization: `Bearer ${makeToken()}` },
  });
  assert.equal(response.status, 404);
  assert.deepEqual(lookupFilter, {
    orderNumber: 'ECP-20261217-ABCD1234',
    userId: customer._id,
  });
});

test('SQLite constraints enforce order status and non-empty commerce items', async () => {
  await connectDatabase(':memory:');
  try {
    const user = await User.create({
      name: 'Test Customer',
      email: 'sqlite-test@example.com',
      passwordHash: 'test-hash',
      businessName: 'Test Cafe',
      businessType: 'Cafe',
      role: 'customer',
    });

    await assert.rejects(
      Order.create({
        orderNumber: 'ECP-20261217-1234567890ABCDEF',
        userId: user._id,
        items: [{ productId, name: 'Kraft Meal Box', quantity: 100 }],
        subtotal: 325,
        total: 325,
        deliveryAddress: {},
        status: 'Awaiting Payment',
      }),
      /CHECK constraint failed/,
    );

    await assert.rejects(
      Quotation.create({
        quotationNumber: 'ECPQ-20261217-1234567890ABCDEF',
        userId: user._id,
        products: [],
        requiredQuantity: 1,
      }),
      /CHECK constraint failed/,
    );
  } finally {
    await disconnectDatabase();
  }
});
