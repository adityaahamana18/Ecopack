import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import app from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import Product from '../src/models/Product.js';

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
});

test('catalogue listing applies escaped search, category, price, sorting, and pagination', async (context) => {
  let filterSeen;
  let sortSeen;
  let skipSeen;
  let limitSeen;
  const products = [{ name: 'Kraft Meal Box', price: 6.5, isDemoData: true }];
  const query = {
    sort(value) {
      sortSeen = value;
      return this;
    },
    skip(value) {
      skipSeen = value;
      return this;
    },
    limit(value) {
      limitSeen = value;
      return this;
    },
    lean: async () => products,
  };

  context.mock.method(Product, 'find', (filter) => {
    filterSeen = filter;
    return query;
  });
  context.mock.method(Product, 'countDocuments', async () => 21);

  const response = await fetch(
    `${baseUrl}/api/products?q=Box%5B&category=Food%20Boxes&minPrice=2&maxPrice=8&sort=price_asc&page=2&limit=5`,
  );
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.deepEqual(body.data, products);
  assert.deepEqual(body.pagination, { page: 2, limit: 5, total: 21, totalPages: 5 });
  assert.equal(filterSeen.isActive, true);
  assert.equal(filterSeen.category, 'Food Boxes');
  assert.deepEqual(filterSeen.price, { $gte: 2, $lte: 8 });
  assert.equal(filterSeen.$or[0].name.test('Box['), true);
  assert.equal(filterSeen.$or[0].name.test('Boxx'), false);
  assert.deepEqual(sortSeen, { price: 1, _id: 1 });
  assert.equal(skipSeen, 5);
  assert.equal(limitSeen, 5);
});

test('categories and product details only expose active catalogue entries', async (context) => {
  context.mock.method(Product, 'distinct', async () => ['Wrapping Paper', 'Bowls']);
  const categoriesResponse = await fetch(`${baseUrl}/api/products/categories`);
  const categoriesBody = await categoriesResponse.json();
  assert.deepEqual(categoriesBody.data, ['Bowls', 'Wrapping Paper']);

  let detailFilter;
  const demoProduct = {
    slug: 'kraft-meal-box-medium',
    isActive: true,
    isDemoData: true,
  };
  context.mock.method(Product, 'findOne', (filter) => {
    detailFilter = filter;
    return { lean: async () => demoProduct };
  });

  const detailResponse = await fetch(`${baseUrl}/api/products/kraft-meal-box-medium`);
  const detailBody = await detailResponse.json();
  assert.equal(detailResponse.status, 200);
  assert.deepEqual(detailBody.data, demoProduct);
  assert.deepEqual(detailFilter, { slug: 'kraft-meal-box-medium', isActive: true });
});

test('invalid price ranges are rejected before querying products', async () => {
  const response = await fetch(`${baseUrl}/api/products?minPrice=10&maxPrice=2`);
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.success, false);
  assert.equal(body.message, 'minPrice cannot be greater than maxPrice.');
});

test('SQLite constraints reject invalid prices, order quantities, and stock values', async () => {
  await connectDatabase(':memory:');
  try {
    await assert.rejects(
      Product.create({
        name: 'Example box',
        slug: 'example-box',
        description: 'Demonstration product.',
        category: 'Food Boxes',
        price: -1,
        minimumOrderQuantity: 1.5,
        availableStock: -2,
        material: 'Paperboard',
        dimensions: 'Example dimensions',
        foodSuitability: ['Verify with supplier before use.'],
      }),
      /CHECK constraint failed/,
    );
  } finally {
    await disconnectDatabase();
  }
});
