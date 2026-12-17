import assert from 'node:assert/strict';
import { test } from 'node:test';
import Product from '../src/models/Product.js';
import { getPackagingRecommendations } from '../src/services/ai.service.js';

const productId = '68b000000000000000000001';
const product = {
  _id: productId,
  slug: 'kraft-meal-box',
  name: 'Kraft Meal Box',
  description: 'Paperboard takeaway box; performance requires supplier testing.',
  category: 'Food Boxes',
  price: 6.5,
  minimumOrderQuantity: 100,
  availableStock: 500,
  material: 'Kraft paperboard',
  dimensions: '700 ml',
  foodSuitability: ['For dry and semi-dry foods; verify grease limits.'],
  features: ['Folded paperboard'],
  image: '',
  isDemoData: true,
};

const input = {
  foodType: 'Fried snacks',
  businessType: 'Cafe',
  quantity: 120,
  budgetPerUnit: 8,
  packagingPreferences: 'Grease-resistant format if supplier documentation supports it.',
};

function mockProductQuery(context, products) {
  let filterSeen;
  const query = {
    sort(value) {
      this.sortValue = value;
      return this;
    },
    limit(value) {
      this.limitValue = value;
      return this;
    },
    lean: async () => products,
  };
  context.mock.method(Product, 'find', (filter) => {
    filterSeen = filter;
    return query;
  });
  return { query, getFilter: () => filterSeen };
}

test('AI recommendation matches only active catalogue IDs and calculates costs from database prices', async (context) => {
  const { query, getFilter } = mockProductQuery(context, [product]);
  let requestUrl;
  let requestOptions;
  const result = await getPackagingRecommendations(input, {
    apiKey: 'server-only-test-key',
    fetchImpl: async (url, options) => {
      requestUrl = url;
      requestOptions = options;
      return {
        ok: true,
        json: async () => ({
          choices: [{
            message: {
              content: JSON.stringify({
                summary: 'This listed format may be worth evaluating for the described menu.',
                recommendations: [{
                  productId,
                  reason: 'Its listed paperboard material and dimensions may suit the portion size.',
                  cautions: 'Grease resistance and food-contact suitability are not verified; test and check documents.',
                  estimatedCost: 1,
                }],
              }),
            },
          }],
        }),
      };
    },
  });

  assert.equal(getFilter().isActive, true);
  assert.deepEqual(query.sortValue, { price: 1, _id: 1 });
  assert.equal(query.limitValue, 50);
  assert.equal(requestUrl, 'https://api.groq.com/openai/v1/chat/completions');
  assert.equal(requestOptions.headers.Authorization, 'Bearer server-only-test-key');
  assert.equal(result.recommendations[0].product._id, productId);
  assert.equal(result.recommendations[0].estimatedQuantity, 120);
  assert.equal(result.recommendations[0].estimatedCost, 780);
  assert.equal(result.recommendations[0].withinBudget, true);
  assert.equal(result.recommendations[0].availabilityNote.includes('Demonstration'), true);
  assert.equal('estimatedCost' in result.recommendations[0], true);
  assert.match(result.verificationNotice, /physical testing/i);
});

test('AI response cannot introduce a product outside the current catalogue', async (context) => {
  mockProductQuery(context, [product]);
  await assert.rejects(
    getPackagingRecommendations(input, {
      apiKey: 'server-only-test-key',
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({
          choices: [{
            message: {
              content: JSON.stringify({
                summary: 'An unsupported recommendation.',
                recommendations: [{
                  productId: '68b000000000000000000999',
                  reason: 'Unsupported item.',
                  cautions: 'No product validation.',
                }],
              }),
            },
          }],
        }),
      }),
    }),
    (error) => error.statusCode === 502,
  );
});

test('AI endpoint fails explicitly when Groq is not configured', async (context) => {
  mockProductQuery(context, [product]);
  await assert.rejects(
    getPackagingRecommendations(input, { apiKey: '' }),
    (error) => error.statusCode === 503 && /not configured/i.test(error.message),
  );
});

test('AI request validation rejects invalid quantities before contacting Groq', async (context) => {
  const { getFilter } = mockProductQuery(context, [product]);
  await assert.rejects(
    getPackagingRecommendations({ ...input, quantity: 0 }, {
      apiKey: 'server-only-test-key',
      fetchImpl: async () => {
        throw new Error('Invalid input must not call Groq.');
      },
    }),
    (error) => error.statusCode === 400,
  );
  assert.equal(getFilter(), undefined);
});
