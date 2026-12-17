import jwt from 'jsonwebtoken';
import RevokedToken from '../models/RevokedToken.js';
import User from '../models/User.js';
import { hashToken } from '../services/auth.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function sendUnauthorized(response, message = 'Authentication required.') {
  return response.status(401).json({ success: false, message });
}

export const authenticate = asyncHandler(async (request, response, next) => {
  const authorization = request.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+([^\s]+)$/i);
  if (!match) {
    return sendUnauthorized(response);
  }

  let claims;
  try {
    claims = jwt.verify(match[1], process.env.JWT_SECRET);
  } catch {
    return sendUnauthorized(response, 'Invalid or expired access token.');
  }

  if (!claims || typeof claims !== 'object'
    || typeof claims.sub !== 'string'
    || !Number.isInteger(claims.exp)) {
    return sendUnauthorized(response, 'Invalid or expired access token.');
  }

  const tokenHash = hashToken(match[1]);
  if (await RevokedToken.exists({ tokenHash })) {
    return sendUnauthorized(response, 'This access token has been revoked.');
  }

  const user = await User.findById(claims.sub)
    .select('_id name email businessName businessType phone role');
  if (!user) {
    return sendUnauthorized(response, 'The account for this token no longer exists.');
  }

  request.user = user;
  request.auth = {
    tokenHash,
    expiresAt: new Date(claims.exp * 1000),
  };
  next();
});

export function requireRole(...roles) {
  return function authorizeRole(request, response, next) {
    if (!request.user) {
      return sendUnauthorized(response);
    }

    if (!roles.includes(request.user.role)) {
      return response.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource.',
      });
    }

    next();
  };
}
