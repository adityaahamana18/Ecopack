import Order from '../models/Order.js';
import {
  generateReferenceNumber,
  loadRequestedProducts,
  normalizeRequestedItems,
  parsePagination,
  requireObject,
  requireText,
} from '../utils/requestValidation.js';
import { createError } from '../utils/createError.js';

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

function validateDeliveryAddress(value) {
  requireObject(value);

  const deliveryAddress = {
    customerName: requireText(value.customerName, 'Customer name', 100, 2),
    businessName: requireText(value.businessName, 'Business name', 120, 2),
    phone: requireText(value.phone, 'Phone number', 10),
    email: requireText(value.email, 'Email address', 254).toLowerCase(),
    address: requireText(value.address, 'Street address', 300, 8),
    city: requireText(value.city, 'City', 80),
    state: requireText(value.state, 'State', 80),
    pinCode: requireText(value.pinCode, 'PIN code', 6),
  };

  if (!/^\d{10}$/.test(deliveryAddress.phone)) {
    throw createError(400, 'Enter a 10-digit phone number.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(deliveryAddress.email)) {
    throw createError(400, 'Enter a valid email address.');
  }
  if (!/^[1-9]\d{5}$/.test(deliveryAddress.pinCode)) {
    throw createError(400, 'Enter a valid 6-digit Indian PIN code.');
  }

  return deliveryAddress;
}

function validateNotes(value) {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string' || value.trim().length > 500) {
    throw createError(400, 'Order notes must be 500 characters or fewer.');
  }
  return value.trim();
}

export async function createCustomerOrder(userId, input) {
  requireObject(input);
  const deliveryAddress = validateDeliveryAddress(input.deliveryAddress);
  const notes = validateNotes(input.notes);
  const requestedItems = normalizeRequestedItems(input.items);
  const products = await loadRequestedProducts(requestedItems, { checkStock: true });

  const items = products.map(({ product, quantity }) => {
    const lineTotal = Math.round(product.price * quantity * 100) / 100;
    if (!Number.isFinite(lineTotal)) {
      throw createError(400, 'The order estimate is too large to process.');
    }

    return {
      productId: product._id,
      name: product.name,
      slug: product.slug,
      category: product.category,
      quantity,
      unitPrice: product.price,
      lineTotal,
      isDemoData: product.isDemoData,
    };
  });

  const subtotal = Math.round(items.reduce((sum, item) => sum + item.lineTotal, 0) * 100) / 100;
  if (!Number.isFinite(subtotal)) {
    throw createError(400, 'The order estimate is too large to process.');
  }

  const order = await Order.create({
    orderNumber: generateReferenceNumber('ECP'),
    userId,
    items,
    subtotal,
    total: subtotal,
    deliveryAddress,
    notes,
    status: 'Pending',
  });

  return order;
}

export async function listCustomerOrders(userId, query) {
  const page = parsePagination(query.page, 'page', 1, 1000000);
  const limit = parsePagination(query.limit, 'limit', 10, 50);
  const filter = { userId };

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
      .lean(),
    Order.countDocuments(filter),
  ]);

  return {
    data: orders,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getCustomerOrder(userId, orderNumber) {
  const normalizedOrderNumber = requireText(orderNumber, 'Order number', 40);
  const order = await Order.findOne({
    orderNumber: normalizedOrderNumber,
    userId,
  }).lean();

  if (!order) throw createError(404, 'Order not found.');
  return order;
}
