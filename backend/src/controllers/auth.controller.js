import RevokedToken from '../models/RevokedToken.js';
import { hashToken, loginCustomer, registerCustomer, toPublicUser } from '../services/auth.service.js';

export async function register(request, response) {
  const result = await registerCustomer(request.body);
  response.status(201).json({ success: true, ...result });
}

export async function login(request, response) {
  const result = await loginCustomer(request.body);
  response.status(200).json({ success: true, ...result });
}

export function getCurrentUser(request, response) {
  response.json({ success: true, user: toPublicUser(request.user) });
}

export async function logout(request, response) {
  await RevokedToken.updateOne(
    { tokenHash: request.auth.tokenHash },
    { $setOnInsert: { expiresAt: request.auth.expiresAt } },
    { upsert: true },
  );

  response.json({ success: true, message: 'Logged out successfully.' });
}
