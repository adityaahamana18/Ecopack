import Order from '../models/Order.js';
import Product, { PRODUCT_CATEGORIES } from '../models/Product.js';
import Quotation from '../models/Quotation.js';
import User from '../models/User.js';
import { createError } from '../utils/createError.js';
import {
  parsePagination,
  requireObject,
  requireText,
} from '../utils/requestValidation.js';

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const ORDER_TRANSITIONS = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Processing', 'Cancelled'],
  Processing: ['Shipped', 'Cancelled'],
  Shipped: ['Delivered'],
  Delivered: [],
  Cancelled: [],
};
const QUOTATION_STATUSES = ['Pending', 'Reviewed', 'Declined', 'Cancelled'];
const QUOTATION_TRANSITIONS = {
  Pending: ['Reviewed', 'Declined', 'Cancelled'],
  Reviewed: ['Declined', 'Cancelled'],
  Declined: [],
  Cancelled: [],
};
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const MAX_QUANTITY = 1000000;

const PRODUCT_FIELDS = new Set([
  'name',
  'slug',
  'description',
  'category',
  'price',
  'minimumOrderQuantity',
  'availableStock',
  'material',
  'dimensions',
  'foodSuitability',
  'features',
  'image',
  'isActive',
  'isDemoData',
]);

function validateId(value) {
  if (typeof value !== 'string' || !OBJECT_ID_PATTERN.test(value)) {
    throw createError(400, 'A valid product ID is required.');
  }
}

function parseLowStockThreshold(value) {
  if (value === undefined) return 100;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw createError(400, 'lowStockThreshold must be a non-negative integer.');
  }
  const threshold = Number(value);
  if (!Number.isSafeInteger(threshold) || threshold > MAX_QUANTITY) {
    throw createError(400, `lowStockThreshold must be between 0 and ${MAX_QUANTITY}.`);
  }
  return threshold;
}

function normalizeStringArray(value, field, maximumItems, maximumLength, allowEmpty) {
  if (!Array.isArray(value) || value.length > maximumItems || (!allowEmpty && value.length === 0)) {
    throw createError(400, `${field} must contain ${allowEmpty ? 'no more than' : 'between 1 and'} ${maximumItems} entries.`);
  }
  return value.map((item) => requireText(item, field, maximumLength));
}

function normalizeProductInput(input, partial = false) {
  requireObject(input);
  const keys = Object.keys(input);
  if (keys.some((key) => !PRODUCT_FIELDS.has(key))) {
    throw createError(400, 'The product request contains unsupported fields.');
  }

  const normalized = {};
  if (input.name !== undefined) normalized.name = requireText(input.name, 'Product name', 120, 2);
  if (input.slug !== undefined) normalized.slug = requireText(input.slug, 'Product slug', 120).toLowerCase();
  if (input.description !== undefined) normalized.description = requireText(input.description, 'Description', 2000, 5);
  if (input.category !== undefined) {
    const category = requireText(input.category, 'Category', 80);
    if (!PRODUCT_CATEGORIES.includes(category)) {
      throw createError(400, 'Select a supported product category.');
    }
    normalized.category = category;
  }
  if (input.price !== undefined) {
    if (typeof input.price !== 'number' || !Number.isFinite(input.price) || input.price < 0 || input.price > 1000000) {
      throw createError(400, 'Price must be a non-negative number no greater than 1000000.');
    }
    normalized.price = input.price;
  }
  for (const field of ['minimumOrderQuantity', 'availableStock']) {
    if (input[field] === undefined) continue;
    const minimum = field === 'minimumOrderQuantity' ? 1 : 0;
    if (!Number.isSafeInteger(input[field]) || input[field] < minimum || input[field] > MAX_QUANTITY) {
      throw createError(400, `${field} must be a whole number between ${minimum} and ${MAX_QUANTITY}.`);
    }
    normalized[field] = input[field];
  }
  if (input.material !== undefined) normalized.material = requireText(input.material, 'Material', 160, 2);
  if (input.dimensions !== undefined) normalized.dimensions = requireText(input.dimensions, 'Dimensions', 120, 1);
  if (input.foodSuitability !== undefined) {
    normalized.foodSuitability = normalizeStringArray(input.foodSuitability, 'Food suitability', 30, 500, false);
  }
  if (input.features !== undefined) {
    normalized.features = normalizeStringArray(input.features, 'Features', 30, 500, true);
  }
  if (input.image !== undefined) {
    if (typeof input.image !== 'string' || input.image.length > 2048
      || (input.image && !/^https:\/\/|^\//.test(input.image))) {
      throw createError(400, 'Image must be an HTTPS URL or a local path.');
    }
    normalized.image = input.image;
  }
  for (const field of ['isActive', 'isDemoData']) {
    if (input[field] === undefined) continue;
    if (typeof input[field] !== 'boolean') {
      throw createError(400, `${field} must be true or false.`);
    }
    normalized[field] = input[field];
  }

  if (partial && keys.length === 0) throw createError(400, 'Provide at least one product field to update.');
  return normalized;
}

function buildMonthSeries(rows, now) {
  const rowByMonth = new Map(rows.map((row) => [row._id, row]));
  return Array.from({ length: 6 }, (_value, index) => {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    const key = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`;
    const row = rowByMonth.get(key);
    return {
      month: key,
      label: new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(monthDate),
      orderRequests: row?.orderRequests || 0,
      estimatedRequestedValue: row?.estimatedRequestedValue || 0,
    };
  });
}

export async function getAdminDashboard(now = new Date()) {
  const firstMonth = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const [
    totalOrders,
    totalCustomers,
    totalProducts,
    pendingOrders,
    monthlyRows,
    recentOrders,
  ] = await Promise.all([
    Order.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments({ isActive: true }),
    Order.countDocuments({ status: 'Pending' }),
    Order.aggregate([
      { $match: { createdAt: { $gte: firstMonth } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m',
              date: '$createdAt',
              timezone: 'Asia/Kolkata',
            },
          },
          orderRequests: { $sum: 1 },
          estimatedRequestedValue: { $sum: '$total' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('userId', 'name email businessName')
      .lean(),
  ]);

  return {
    metrics: { totalOrders, totalCustomers, totalProducts, pendingOrders },
    monthlyOrderRequests: buildMonthSeries(monthlyRows, now),
    recentOrders,
    analyticsNotice: 'Order value is an estimate based on submitted requests, not revenue or completed sales. No online payments are processed.',
  };
}

export async function listAdminProducts(query) {
  const page = parsePagination(query.page, 'page', 1, 1000000);
  const limit = parsePagination(query.limit, 'limit', 50, 100);
  const [products, total] = await Promise.all([
    Product.find()
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(),
  ]);
  return {
    data: products,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function listAdminCategories() {
  const counts = await Promise.all(PRODUCT_CATEGORIES.map(async (name) => ({
    name,
    productCount: await Product.countDocuments({ category: name }),
  })));
  return counts;
}

export async function createAdminProduct(input) {
  const fields = normalizeProductInput(input);
  const product = await Product.create({ ...fields, isDemoData: fields.isDemoData ?? true });
  return product;
}

export async function updateAdminProduct(id, input) {
  validateId(id);
  const fields = normalizeProductInput(input, true);
  const product = await Product.findByIdAndUpdate(id, { $set: fields }, {
    new: true,
    runValidators: true,
  });
  if (!product) throw createError(404, 'Product not found.');
  return product;
}

export async function deactivateAdminProduct(id) {
  validateId(id);
  const product = await Product.findByIdAndUpdate(id, { $set: { isActive: false } }, {
    new: true,
    runValidators: true,
  });
  if (!product) throw createError(404, 'Product not found.');
  return product;
}

export async function listAdminOrders(query) {
  const page = parsePagination(query.page, 'page', 1, 1000000);
  const limit = parsePagination(query.limit, 'limit', 25, 100);
  const filter = {};
  if (query.status !== undefined) {
    if (typeof query.status !== 'string' || !ORDER_STATUSES.includes(query.status)) {
      throw createError(400, 'Select a valid order status.');
    }
    filter.status = query.status;
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('userId', 'name email businessName phone')
      .lean(),
    Order.countDocuments(filter),
  ]);
  return {
    data: orders,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function updateAdminOrderStatus(orderNumber, status) {
  if (typeof status !== 'string' || !ORDER_STATUSES.includes(status)) {
    throw createError(400, 'Select a valid order status.');
  }
  const currentOrder = await Order.findOne({ orderNumber }).lean();
  if (!currentOrder) throw createError(404, 'Order not found.');
  if (status === currentOrder.status) return currentOrder;
  if (!ORDER_TRANSITIONS[currentOrder.status]?.includes(status)) {
    throw createError(409, `Order status cannot move from ${currentOrder.status} to ${status}.`);
  }
  const order = await Order.findOneAndUpdate(
    { orderNumber, status: currentOrder.status },
    { $set: { status } },
    { new: true, runValidators: true },
  );
  if (!order) throw createError(409, 'Order status changed during this update. Reload and try again.');
  return order;
}

export async function listAdminQuotations(query) {
  const page = parsePagination(query.page, 'page', 1, 1000000);
  const limit = parsePagination(query.limit, 'limit', 25, 100);
  const filter = {};
  if (query.status !== undefined) {
    if (typeof query.status !== 'string' || !QUOTATION_STATUSES.includes(query.status)) {
      throw createError(400, 'Select a valid quotation status.');
    }
    filter.status = query.status;
  }

  const [quotations, total] = await Promise.all([
    Quotation.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('userId', 'name email businessName phone')
      .lean(),
    Quotation.countDocuments(filter),
  ]);
  return {
    data: quotations,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getAdminQuotation(quotationNumber) {
  const number = requireText(quotationNumber, 'Quotation number', 40);
  const quotation = await Quotation.findOne({ quotationNumber: number })
    .select('+branding.logoDataUrl')
    .populate('userId', 'name email businessName phone')
    .lean();
  if (!quotation) throw createError(404, 'Quotation not found.');
  return quotation;
}

export async function updateAdminQuotationStatus(quotationNumber, status) {
  if (typeof status !== 'string' || !QUOTATION_STATUSES.includes(status)) {
    throw createError(400, 'Select a valid quotation status.');
  }
  const currentQuotation = await Quotation.findOne({ quotationNumber }).lean();
  if (!currentQuotation) throw createError(404, 'Quotation not found.');
  if (status === currentQuotation.status) return currentQuotation;
  if (!QUOTATION_TRANSITIONS[currentQuotation.status]?.includes(status)) {
    throw createError(409, `Quotation status cannot move from ${currentQuotation.status} to ${status}.`);
  }
  const quotation = await Quotation.findOneAndUpdate(
    { quotationNumber, status: currentQuotation.status },
    { $set: { status } },
    { new: true, runValidators: true },
  );
  if (!quotation) throw createError(409, 'Quotation status changed during this update. Reload and try again.');
  return quotation;
}

export async function listAdminInventory(query) {
  const threshold = parseLowStockThreshold(query.lowStockThreshold);
  const products = await Product.find()
    .sort({ availableStock: 1, name: 1 })
    .lean();
  const data = products.map((product) => ({
    ...product,
    lowStock: !product.isDemoData && product.availableStock <= threshold,
  }));
  return {
    data,
    lowStockThreshold: threshold,
    lowStockCount: data.filter((product) => product.lowStock).length,
  };
}

export async function updateAdminInventory(id, input) {
  validateId(id);
  requireObject(input);
  const allowedFields = new Set(['availableStock', 'price']);
  const keys = Object.keys(input);
  if (keys.length === 0 || keys.some((key) => !allowedFields.has(key))) {
    throw createError(400, 'Update available stock or price.');
  }

  const fields = {};
  if (input.availableStock !== undefined) {
    if (!Number.isSafeInteger(input.availableStock)
      || input.availableStock < 0
      || input.availableStock > MAX_QUANTITY) {
      throw createError(400, `availableStock must be a whole number between 0 and ${MAX_QUANTITY}.`);
    }
    fields.availableStock = input.availableStock;
  }
  if (input.price !== undefined) {
    if (typeof input.price !== 'number' || !Number.isFinite(input.price)
      || input.price < 0 || input.price > 1000000) {
      throw createError(400, 'Price must be a non-negative number no greater than 1000000.');
    }
    fields.price = input.price;
  }

  const product = await Product.findByIdAndUpdate(id, { $set: fields }, {
    new: true,
    runValidators: true,
  });
  if (!product) throw createError(404, 'Product not found.');
  return product;
}
