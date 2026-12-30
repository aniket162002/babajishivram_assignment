const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const loginRateLimiter = rateLimit({
  windowMs: env.loginRateLimitWindowMs,
  max: env.loginRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'TOO_MANY_LOGIN_ATTEMPTS',
    message: `Too many login attempts from this IP. Please try again after ${Math.ceil(
      env.loginRateLimitWindowMs / 60000
    )} minutes.`,
  },
});

module.exports = { loginRateLimiter };
