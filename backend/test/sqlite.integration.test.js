import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import Product from '../src/models/Product.js';
import RevokedToken from '../src/models/RevokedToken.js';
import {
  getAdminDashboard,
  getAdminQuotation,
  listAdminOrders,
  listAdminQuotations,
} from '../src/services/admin.service.js';
import { loginCustomer, registerCustomer } from '../src/services/auth.service.js';
import { createCustomerOrder, listCustomerOrders } from '../src/services/order.service.js';
import { createCustomerQuotation, getCustomerQuotation } from '../src/services/quotation.service.js';

const previousSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = 'ecopack-sqlite-integration-secret-over-32-characters';

after(async () => {
  await disconnectDatabase();
  if (previousSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = previousSecret;
});

test('local SQLite persists and serves the customer, order, quotation, and admin workflows', async () => {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'ecopack-sqlite-'));
  const databasePath = path.join(directory, 'ecopack.sqlite');
  try {
    await connectDatabase(databasePath);
    const registration = await registerCustomer({
      name: 'Local Test User',
      email: 'sqlite-customer@example.com',
      password: 'local-test-password',
      businessName: 'Local Cafe',
      businessType: 'Cafe',
      phone: '9876543210',
    });
    const login = await loginCustomer({
      email: 'SQLITE-CUSTOMER@example.com',
      password: 'local-test-password',
    });
    assert.equal(login.user.id, registration.user.id);
    assert.equal(login.user.role, 'customer');

    const product = await Product.create({
      name: 'Local Kraft Box',
      slug: 'local-kraft-box',
      description: 'Local demonstration catalogue product.',
      category: 'Food Boxes',
      price: 4.5,
      minimumOrderQuantity: 100,
      availableStock: 800,
      material: 'Kraft paperboard',
      dimensions: '600 ml',
      foodSuitability: ['Verify supplier performance before use.'],
      features: [],
      image: '',
      isActive: true,
      isDemoData: true,
    });

    const orders = await createCustomerOrder(registration.user.id, {
      items: [{ productId: product._id, quantity: 150 }],
      deliveryAddress: {
        customerName: 'Local Test User',
        businessName: 'Local Cafe',
        phone: '9876543210',
        email: 'sqlite-customer@example.com',
        address: '12 Local Market Road',
        city: 'Pune',
        state: 'Maharashtra',
        pinCode: '411001',
      },
      notes: 'SQLite persistence check.',
    });
    assert.equal(orders.status, 'Pending');
    assert.equal(orders.total, 675);
    const customerOrders = await listCustomerOrders(registration.user.id, {});
    assert.equal(customerOrders.data[0].orderNumber, orders.orderNumber);

    const imageBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const quotation = await createCustomerQuotation(registration.user.id, {
      products: [{ productId: product._id, quantity: 150 }],
      customizationRequirements: 'Place the logo near the centre.',
      message: 'Please review this mockup.',
      branding: {
        productId: product._id,
        logoDataUrl: `data:image/png;base64,${imageBytes.toString('base64')}`,
        logoFileName: 'local-logo.png',
        logoScale: 1,
        logoPositionX: 50,
        logoPositionY: 45,
      },
    });
    const customerQuotation = await getCustomerQuotation(registration.user.id, quotation.quotationNumber);
    assert.equal(customerQuotation.branding.logoDataUrl, quotation.branding.logoDataUrl);
    const adminQuotations = await listAdminQuotations({});
    assert.equal('logoDataUrl' in adminQuotations.data[0].branding, false);
    assert.equal((await getAdminQuotation(quotation.quotationNumber)).branding.logoDataUrl, quotation.branding.logoDataUrl);

    const adminOrders = await listAdminOrders({});
    assert.equal(adminOrders.data[0].userId.email, registration.user.email);
    const dashboard = await getAdminDashboard();
    assert.equal(dashboard.metrics.totalOrders, 1);
    assert.equal(dashboard.metrics.totalCustomers, 1);
    assert.equal(dashboard.monthlyOrderRequests.reduce((sum, month) => sum + month.orderRequests, 0), 1);

    await RevokedToken.updateOne(
      { tokenHash: 'local-test-token-hash' },
      { $setOnInsert: { expiresAt: new Date(Date.now() + 60_000) } },
      { upsert: true },
    );
    assert.ok(await RevokedToken.exists({ tokenHash: 'local-test-token-hash' }));

    await disconnectDatabase();
    await connectDatabase(databasePath);
    assert.equal((await Product.findOne({ slug: 'local-kraft-box' }).lean())._id, product._id);
    assert.equal((await listCustomerOrders(registration.user.id, {})).data.length, 1);
  } finally {
    await disconnectDatabase();
    rmSync(directory, { recursive: true, force: true });
  }
});
