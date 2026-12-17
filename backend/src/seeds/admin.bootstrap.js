import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { loadEnvironment } from '../config/env.js';
import User, { BUSINESS_TYPES } from '../models/User.js';

function requiredEnvironment(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required to provision an administrator.`);
  return value;
}

function validateCredentials() {
  const name = requiredEnvironment('ADMIN_NAME');
  const email = requiredEnvironment('ADMIN_EMAIL').toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const businessName = requiredEnvironment('ADMIN_BUSINESS_NAME');
  const businessType = requiredEnvironment('ADMIN_BUSINESS_TYPE');

  if (name.length < 2 || name.length > 100) {
    throw new Error('ADMIN_NAME must be between 2 and 100 characters.');
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('ADMIN_EMAIL must be a valid email address.');
  }
  if (typeof password !== 'string'
    || password.length < 8
    || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters and no more than 72 UTF-8 bytes.');
  }
  if (businessName.length < 2 || businessName.length > 120) {
    throw new Error('ADMIN_BUSINESS_NAME must be between 2 and 120 characters.');
  }
  if (!BUSINESS_TYPES.includes(businessType)) {
    throw new Error(`ADMIN_BUSINESS_TYPE must be one of: ${BUSINESS_TYPES.join(', ')}.`);
  }

  return { name, email, password, businessName, businessType };
}

async function provisionAdmin() {
  const config = loadEnvironment();
  const admin = validateCredentials();
  await connectDatabase(config.databasePath);
  try {
    if (await User.exists({ email: admin.email })) {
      throw new Error('An account with ADMIN_EMAIL already exists; no account was changed.');
    }

    await User.create({
      name: admin.name,
      email: admin.email,
      passwordHash: await bcrypt.hash(admin.password, 12),
      businessName: admin.businessName,
      businessType: admin.businessType,
      role: 'admin',
    });
    console.info(`Administrator account created for ${admin.email}.`);
  } finally {
    await disconnectDatabase();
  }
}

provisionAdmin().catch((error) => {
  console.error(`Administrator provisioning failed: ${error.message}`);
  process.exitCode = 1;
});
