import { randomUUID } from 'node:crypto';
import Product from '../models/Product.js';
import { createError } from './createError.js';

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const MAX_REQUEST_ITEMS = 25;
const MAX_REQUEST_QUANTITY = 1000000;

export function requireObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw createError(400, 'A JSON object is required.');
  }
}

export function requireText(value, field, maxLength, minimumLength = 1) {
  if (typeof value !== 'string') {
    throw createError(400, `${field} is required.`);
  }

  const normalized = value.trim();
  if (normalized.length < minimumLength || normalized.length > maxLength) {
    throw createError(400, `${field} must be between ${minimumLength} and ${maxLength} characters.`);
  }

  return normalized;
}

export function normalizeRequestedItems(value) {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_REQUEST_ITEMS) {
    throw createError(400, `Select between 1 and ${MAX_REQUEST_ITEMS} products.`);
  }

  const seenProductIds = new Set();
  return value.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw createError(400, 'Each product request must include a product ID and quantity.');
    }

    if (typeof item.productId !== 'string' || !OBJECT_ID_PATTERN.test(item.productId)) {
      throw createError(400, 'A product ID is invalid.');
    }

    const productId = item.productId.toLowerCase();
    if (seenProductIds.has(productId)) {
      throw createError(400, 'Each product may only appear once in a request.');
    }
    seenProductIds.add(productId);

    if (!Number.isSafeInteger(item.quantity)
      || item.quantity < 1
      || item.quantity > MAX_REQUEST_QUANTITY) {
      throw createError(400, `Product quantities must be whole numbers between 1 and ${MAX_REQUEST_QUANTITY}.`);
    }

    return { productId, quantity: item.quantity };
  });
}

export async function loadRequestedProducts(requestedItems, { checkStock = false } = {}) {
  const productIds = requestedItems.map(({ productId }) => productId);
  const products = await Product.find({
    _id: { $in: productIds },
    isActive: true,
  }).lean();
  const byId = new Map(products.map((product) => [String(product._id).toLowerCase(), product]));

  return requestedItems.map((requestedItem) => {
    const product = byId.get(requestedItem.productId);
    if (!product) {
      throw createError(409, 'One or more selected products are no longer available.');
    }

    if (requestedItem.quantity < product.minimumOrderQuantity) {
      throw createError(
        400,
        `${product.name} requires a minimum order of ${product.minimumOrderQuantity.toLocaleString('en-IN')} units.`,
      );
    }

    if (checkStock && !product.isDemoData && requestedItem.quantity > product.availableStock) {
      throw createError(
        409,
        `The listed stock for ${product.name} is below the requested quantity. Request a quotation for sourcing options.`,
      );
    }

    return { product, quantity: requestedItem.quantity };
  });
}

export function generateReferenceNumber(prefix) {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = randomUUID().replace(/-/g, '').slice(0, 16).toUpperCase();
  return `${prefix}-${date}-${randomPart}`;
}

export function parsePagination(value, name, defaultValue, maximum) {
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
