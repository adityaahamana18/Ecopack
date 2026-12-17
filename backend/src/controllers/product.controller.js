import Product, { PRODUCT_CATEGORIES } from '../models/Product.js';
import { createError } from '../utils/createError.js';

const SORT_OPTIONS = {
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: 1 },
  newest: { createdAt: -1, _id: -1 },
};

function parsePositiveInteger(value, name, defaultValue, maximum) {
  if (value === undefined) return defaultValue;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw createError(400, `${name} must be a positive integer.`);
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
    throw createError(400, `${name} must be between 1 and ${maximum}.`);
  }

  return parsed;
}

function parsePrice(value, name) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.trim() === '') {
    throw createError(400, `${name} must be a non-negative number.`);
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw createError(400, `${name} must be a non-negative number.`);
  }

  return parsed;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listProducts(request, response) {
  const filter = { isActive: true };
  const search = request.query.q;
  if (search !== undefined) {
    if (typeof search !== 'string' || search.trim().length > 80) {
      throw createError(400, 'Search must be 80 characters or fewer.');
    }

    const normalizedSearch = search.trim();
    if (normalizedSearch) {
      const matcher = new RegExp(escapeRegex(normalizedSearch), 'i');
      filter.$or = [
        { name: matcher },
        { description: matcher },
        { category: matcher },
        { material: matcher },
        { foodSuitability: matcher },
      ];
    }
  }

  const category = request.query.category;
  if (category !== undefined) {
    if (typeof category !== 'string' || !PRODUCT_CATEGORIES.includes(category)) {
      throw createError(400, 'Select a valid product category.');
    }
    filter.category = category;
  }

  const minimumPrice = parsePrice(request.query.minPrice, 'minPrice');
  const maximumPrice = parsePrice(request.query.maxPrice, 'maxPrice');
  if (minimumPrice !== undefined || maximumPrice !== undefined) {
    filter.price = {};
    if (minimumPrice !== undefined) filter.price.$gte = minimumPrice;
    if (maximumPrice !== undefined) filter.price.$lte = maximumPrice;
  }
  if (minimumPrice !== undefined && maximumPrice !== undefined && minimumPrice > maximumPrice) {
    throw createError(400, 'minPrice cannot be greater than maxPrice.');
  }

  const page = parsePositiveInteger(request.query.page, 'page', 1, 1000000);
  const limit = parsePositiveInteger(request.query.limit, 'limit', 12, 50);
  const sortName = request.query.sort || 'newest';
  if (typeof sortName !== 'string' || !SORT_OPTIONS[sortName]) {
    throw createError(400, 'sort must be price_asc, price_desc, or newest.');
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(SORT_OPTIONS[sortName])
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  response.json({
    success: true,
    data: products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}

export async function getProductCategories(_request, response) {
  const categories = await Product.distinct('category', { isActive: true });
  response.json({
    success: true,
    data: categories.sort((left, right) => left.localeCompare(right)),
  });
}

export async function getProductBySlug(request, response) {
  const product = await Product.findOne({
    slug: request.params.slug,
    isActive: true,
  }).lean();

  if (!product) {
    throw createError(404, 'Product not found.');
  }

  response.json({ success: true, data: product });
}
