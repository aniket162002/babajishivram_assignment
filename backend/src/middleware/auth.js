const jwt = require('jsonwebtoken');
const env = require('../config/env');
const prisma = require('../config/prisma');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      return res.status(401).json({
        success: false,
        code: 'TOKEN_MISSING',
        message: 'Authentication token is required.',
      });
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch {
      return res.status(401).json({
        success: false,
        code: 'TOKEN_INVALID',
        message: 'Your session token is invalid or expired. Please log in again.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        role: true,
        timezone: true,
        activeSessionId: true,
        lastLoginAt: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        code: 'USER_NOT_FOUND',
        message: 'Account no longer exists.',
      });
    }

    // Single-session enforcement
    if (!user.activeSessionId || user.activeSessionId !== payload.sessionId) {
      return res.status(401).json({
        success: false,
        code: 'SESSION_REVOKED',
        message: 'You have logged in from another browser or device, so you have been logged out from here.',
      });
    }

    req.user = user;
    req.sessionId = payload.sessionId;
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      code: 'FORBIDDEN',
      message: 'Admin privileges are required to perform this action.',
    });
  }
  return next();
}

module.exports = {
  authenticate,
  requireAdmin,
};
