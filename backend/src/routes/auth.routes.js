const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const env = require('../config/env');
const { authenticate } = require('../middleware/auth');
const { loginRateLimiter } = require('../middleware/rateLimiter');
const { emitSessionRevoked } = require('../socket');
const { normalizeTimeZone } = require('../utils/timezone');
const { loginSchema, registerSchema, updateTimezoneSchema } = require('../validators/schemas');

const router = express.Router();

function sanitizeUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    timezone: user.timezone,
    lastLoginAt: user.lastLoginAt,
  };
}

/**
 * POST /api/auth/register
 * Create a standard user account.
 */
router.post('/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(data.password, 10);
    const timezone = normalizeTimeZone(data.timezone, 'Asia/Kolkata');

    const user = await prisma.user.create({
      data: {
        username: data.username,
        email: data.email.toLowerCase(),
        fullName: data.fullName,
        passwordHash,
        role: 'USER',
        timezone,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Account created successfully. You can now log in.',
      user: sanitizeUser(user),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/auth/login
 * Rate-limited login with single-session enforcement & real-time revocation.
 */
router.post('/login', loginRateLimiter, async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { username: data.username },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid username or password.',
      });
    }

    const passwordValid = await bcrypt.compare(data.password, user.passwordHash);
    if (!passwordValid) {
      return res.status(401).json({
        success: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid username or password.',
      });
    }

    const previousSessionId = user.activeSessionId;
    const newSessionId = crypto.randomUUID();
    const userAgent = String(req.headers['user-agent'] || 'Unknown browser').slice(0, 250);
    const timezone = data.timezone ? normalizeTimeZone(data.timezone, user.timezone) : user.timezone;

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        activeSessionId: newSessionId,
        lastLoginAt: new Date(),
        lastUserAgent: userAgent,
        timezone,
      },
    });

    // Real-time notification to previous browser session (e.g., Safari -> Chrome scenario)
    if (previousSessionId) {
      emitSessionRevoked(previousSessionId, { userAgent });
    }

    const token = jwt.sign(
      {
        userId: updatedUser.id,
        username: updatedUser.username,
        role: updatedUser.role,
        sessionId: newSessionId,
      },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    return res.json({
      success: true,
      message: previousSessionId
        ? 'Logged in successfully. Your previous session on another browser has been logged out.'
        : 'Logged in successfully.',
      token,
      sessionRevokedPrevious: Boolean(previousSessionId),
      user: sanitizeUser(updatedUser),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/auth/logout
 */
router.post('/logout', authenticate, async (req, res, next) => {
  try {
    await prisma.user.update({
      where: { id: req.user.id },
      data: { activeSessionId: null },
    });
    return res.json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/auth/me
 */
router.get('/me', authenticate, async (req, res) => {
  return res.json({
    success: true,
    user: sanitizeUser(req.user),
    sessionId: req.sessionId,
  });
});

/**
 * PATCH /api/auth/timezone
 * Update authenticated user's preferred timezone.
 */
router.patch('/timezone', authenticate, async (req, res, next) => {
  try {
    const { timezone } = updateTimezoneSchema.parse(req.body);
    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: { timezone },
    });
    return res.json({
      success: true,
      message: `Timezone updated to ${timezone}.`,
      user: sanitizeUser(updated),
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
