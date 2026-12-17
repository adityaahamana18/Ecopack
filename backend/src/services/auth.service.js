import { createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User, { BUSINESS_TYPES } from '../models/User.js';
import { createError } from '../utils/createError.js';

const PASSWORD_MAX_BYTES = 72;
const PASSWORD_MIN_LENGTH = 8;

function validateEmail(value) {
  if (typeof value !== 'string') {
    throw createError(400, 'A valid email address is required.');
  }

  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw createError(400, 'A valid email address is required.');
  }

  return email;
}

function validatePassword(value) {
  if (typeof value !== 'string'
    || value.length < PASSWORD_MIN_LENGTH
    || Buffer.byteLength(value, 'utf8') > PASSWORD_MAX_BYTES) {
    throw createError(400, 'Password must be at least 8 characters and no more than 72 UTF-8 bytes.');
  }

  return value;
}

function requireTrimmedString(value, field, maxLength) {
  if (typeof value !== 'string') {
    throw createError(400, `${field} is required.`);
  }

  const normalized = value.trim();
  if (normalized.length < 2 || normalized.length > maxLength) {
    throw createError(400, `${field} must be between 2 and ${maxLength} characters.`);
  }

  return normalized;
}

export function toPublicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    businessName: user.businessName,
    businessType: user.businessType,
    phone: user.phone || '',
    role: user.role,
  };
}

function createAccessToken(user) {
  return jwt.sign(
    { sub: user._id.toString() },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
  );
}

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function validateInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw createError(400, 'A JSON object is required.');
  }
}

export async function registerCustomer(input) {
  validateInput(input);
  const name = requireTrimmedString(input.name, 'Name', 100);
  const email = validateEmail(input.email);
  const password = validatePassword(input.password);
  const businessName = requireTrimmedString(input.businessName, 'Business name', 120);

  if (!BUSINESS_TYPES.includes(input.businessType)) {
    throw createError(400, 'Select a valid business type.');
  }

  if (input.phone !== undefined && input.phone !== null && typeof input.phone !== 'string') {
    throw createError(400, 'Enter a valid phone number.');
  }

  const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
  if (phone && (!/^[+\d() -]{7,20}$/.test(phone))) {
    throw createError(400, 'Enter a valid phone number.');
  }

  if (await User.exists({ email })) {
    throw createError(409, 'An account with this email already exists.');
  }

  const user = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    businessName,
    businessType: input.businessType,
    phone,
    role: 'customer',
  });

  return {
    token: createAccessToken(user),
    user: toPublicUser(user),
  };
}

export async function loginCustomer(input) {
  validateInput(input);
  const email = validateEmail(input.email);
  if (typeof input.password !== 'string'
    || input.password.length === 0
    || Buffer.byteLength(input.password, 'utf8') > PASSWORD_MAX_BYTES) {
    throw createError(400, 'Email and password are required.');
  }

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw createError(401, 'Email or password is incorrect.');
  }

  return {
    token: createAccessToken(user),
    user: toPublicUser(user),
  };
}
