const { getRedisClient, isAvailable } = require('../config/redis');

/**
 * Rate Limiter Factory
 * @param {string} prefix - Redis key prefix e.g., 'rate_limit:login'
 * @param {number} maxRequests - Max requests allowed within the window
 * @param {number} windowSeconds - Time window in seconds
 */
const rateLimiter = (prefix, maxRequests, windowSeconds) => {
  return async (req, res, next) => {
    // If Redis is not available, bypass rate limiting
    if (!isAvailable()) {
      return next();
    }

    try {
      const client = getRedisClient();
      
      // Determine identifier: use IP or user ID if authenticated
      const identifier = req.user ? req.user.id : req.ip;
      const key = `roomwe:${prefix}:${identifier}`;

      // Increment the counter
      const current = await client.incr(key);

      // If it's a new key, set the expiration
      if (current === 1) {
        await client.expire(key, windowSeconds);
      }

      if (current > maxRequests) {
        return res.status(429).json({
          success: false,
          message: 'Too many requests, please try again later.'
        });
      }

      next();
    } catch (error) {
      console.error(`Rate limiter error for ${prefix}:`, error.message);
      // Fail safely, allow request
      next();
    }
  };
};

module.exports = {
  rateLimiter
};
