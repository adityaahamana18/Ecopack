import Quotation from '../models/Quotation.js';
import {
  generateReferenceNumber,
  loadRequestedProducts,
  normalizeRequestedItems,
  parsePagination,
  requireObject,
} from '../utils/requestValidation.js';
import { createError } from '../utils/createError.js';

function optionalText(value, field, maxLength) {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string' || value.trim().length > maxLength) {
    throw createError(400, `${field} must be ${maxLength} characters or fewer.`);
  }
  return value.trim();
}

function validateBranding(value, requestedItems) {
  if (value === undefined) return undefined;
  requireObject(value);

  if (typeof value.productId !== 'string'
    || !requestedItems.some(({ productId }) => productId === value.productId.toLowerCase())) {
    throw createError(400, 'The branding product must be included in the quotation request.');
  }

  if (typeof value.logoDataUrl !== 'string' || value.logoDataUrl.length > 700000) {
    throw createError(400, 'Upload a logo image no larger than 512 KB.');
  }

  const imageMatch = value.logoDataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!imageMatch) {
    throw createError(400, 'Logo files must be PNG, JPEG, or WebP images.');
  }

  const logoBuffer = Buffer.from(imageMatch[2], 'base64');
  const imageSignatures = {
    'image/png': logoBuffer.length >= 8
      && logoBuffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    'image/jpeg': logoBuffer.length >= 3
      && logoBuffer[0] === 0xff && logoBuffer[1] === 0xd8 && logoBuffer[2] === 0xff,
    'image/webp': logoBuffer.length >= 12
      && logoBuffer.toString('ascii', 0, 4) === 'RIFF'
      && logoBuffer.toString('ascii', 8, 12) === 'WEBP',
  };
  if (!imageSignatures[imageMatch[1]]) {
    throw createError(400, 'The uploaded file does not match its declared image type.');
  }

  if (typeof value.logoFileName !== 'string' || value.logoFileName.trim().length === 0) {
    throw createError(400, 'The logo file name is required.');
  }
  const logoFileName = value.logoFileName.trim().replace(/[^\w.-]/g, '_').slice(0, 120);
  const logoScale = value.logoScale;
  const logoPositionX = value.logoPositionX;
  const logoPositionY = value.logoPositionY;
  if (typeof logoScale !== 'number' || !Number.isFinite(logoScale) || logoScale < 0.5 || logoScale > 1.5
    || typeof logoPositionX !== 'number' || !Number.isFinite(logoPositionX) || logoPositionX < 0 || logoPositionX > 100
    || typeof logoPositionY !== 'number' || !Number.isFinite(logoPositionY) || logoPositionY < 0 || logoPositionY > 100) {
    throw createError(400, 'Branding preview size and position are invalid.');
  }

  return {
    productId: value.productId.toLowerCase(),
    logoDataUrl: value.logoDataUrl,
    logoFileName,
    logoMimeType: imageMatch[1],
    logoScale,
    logoPositionX,
    logoPositionY,
  };
}

export async function createCustomerQuotation(userId, input) {
  requireObject(input);
  const requestedItems = normalizeRequestedItems(input.products);
  const products = await loadRequestedProducts(requestedItems);
  const branding = validateBranding(input.branding, requestedItems);
  const customizationRequirements = optionalText(
    input.customizationRequirements,
    'Customization requirements',
    1000,
  );
  const message = optionalText(input.message, 'Message', 1000);

  if (!customizationRequirements && !message) {
    throw createError(400, 'Add a message or describe your customization requirements.');
  }
  if (branding && !customizationRequirements) {
    throw createError(400, 'Describe your branding or customization requirements.');
  }

  const requiredQuantity = products.reduce((sum, item) => sum + item.quantity, 0);
  if (!Number.isSafeInteger(requiredQuantity)) {
    throw createError(400, 'The requested quantity is too large to process.');
  }

  const quotation = await Quotation.create({
    quotationNumber: generateReferenceNumber('ECPQ'),
    userId,
    products: products.map(({ product, quantity }) => ({
      productId: product._id,
      name: product.name,
      slug: product.slug,
      quantity,
      isDemoData: product.isDemoData,
    })),
    requiredQuantity,
    customizationRequirements,
    message,
    branding,
    status: 'Pending',
  });

  return quotation;
}

export async function listCustomerQuotations(userId, query) {
  const page = parsePagination(query.page, 'page', 1, 1000000);
  const limit = parsePagination(query.limit, 'limit', 10, 50);
  const [quotations, total] = await Promise.all([
    Quotation.find({ userId })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Quotation.countDocuments({ userId }),
  ]);

  return {
    data: quotations,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getCustomerQuotation(userId, quotationNumber) {
  const normalizedQuotationNumber = typeof quotationNumber === 'string'
    ? quotationNumber.trim()
    : '';
  if (!normalizedQuotationNumber || normalizedQuotationNumber.length > 40) {
    throw createError(400, 'A valid quotation number is required.');
  }

  const quotation = await Quotation.findOne({
    quotationNumber: normalizedQuotationNumber,
    userId,
  }).select('+branding.logoDataUrl').lean();

  if (!quotation) throw createError(404, 'Quotation not found.');
  return quotation;
}
