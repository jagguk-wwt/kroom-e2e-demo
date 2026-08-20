const { getRedisClient, isRedisConnected, incrementHit, incrementMiss, incrementError } = require('../config/redis');
const config = require('../config');

/**
 * Cache middleware for GET requests
 * Checks Redis cache before proceeding to route handler
 * @param {number} ttl - Time to live in seconds (optional, defaults to config value)
 */
function cacheMiddleware(ttl = null) {
  return async (req, res, next) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    // Skip if caching is disabled
    if (!config.cache.enabled) {
      return next();
    }

    // Skip if Redis is not connected
    if (!isRedisConnected()) {
      console.warn('Redis not connected, skipping cache');
      return next();
    }

    try {
      const redisClient = getRedisClient();
      const cacheKey = generateCacheKey(req);

      // Try to get cached response
      const cachedData = await redisClient.get(cacheKey);

      if (cachedData) {
        // Cache hit
        incrementHit();
        console.log(`Cache HIT: ${cacheKey}`);
        
        const parsedData = JSON.parse(cachedData);
        return res.status(200).json({
          ...parsedData,
          _cached: true,
          _cacheKey: cacheKey
        });
      }

      // Cache miss - store original res.json to intercept response
      incrementMiss();
      console.log(`Cache MISS: ${cacheKey}`);

      const originalJson = res.json.bind(res);
      
      res.json = function(data) {
        // Cache the response
        const cacheTTL = ttl || config.cache.defaultTTL;
        cacheResponse(cacheKey, data, cacheTTL).catch(err => {
          console.error('Error caching response:', err);
          incrementError();
        });

        // Send response
        return originalJson(data);
      };

      next();
    } catch (error) {
      console.error('Cache middleware error:', error);
      incrementError();
      // Continue without cache on error
      next();
    }
  };
}

/**
 * Generate a unique cache key based on request
 * @param {Object} req - Express request object
 * @returns {string} Cache key
 */
function generateCacheKey(req) {
  const path = req.path;
  const query = JSON.stringify(req.query);
  const userId = req.user?.id || 'anonymous';
  
  return `cache:${req.method}:${path}:${query}:${userId}`;
}

/**
 * Cache a response in Redis
 * @param {string} key - Cache key
 * @param {Object} data - Data to cache
 * @param {number} ttl - Time to live in seconds
 */
async function cacheResponse(key, data, ttl) {
  try {
    if (!isRedisConnected()) {
      return;
    }

    const redisClient = getRedisClient();
    const serializedData = JSON.stringify(data);
    
    await redisClient.setEx(key, ttl, serializedData);
    console.log(`Cached response: ${key} (TTL: ${ttl}s)`);
  } catch (error) {
    console.error('Error caching response:', error);
    incrementError();
    throw error;
  }
}

/**
 * Invalidate cache entries by pattern
 * @param {string} pattern - Redis key pattern (e.g., 'cache:GET:/api/users:*')
 */
async function invalidateCache(pattern) {
  try {
    if (!isRedisConnected()) {
      console.warn('Redis not connected, cannot invalidate cache');
      return 0;
    }

    const redisClient = getRedisClient();
    const keys = await redisClient.keys(pattern);
    
    if (keys.length === 0) {
      console.log(`No cache entries found for pattern: ${pattern}`);
      return 0;
    }

    await redisClient.del(keys);
    console.log(`Invalidated ${keys.length} cache entries for pattern: ${pattern}`);
    return keys.length;
  } catch (error) {
    console.error('Error invalidating cache:', error);
    incrementError();
    throw error;
  }
}

/**
 * Clear all cache entries
 */
async function clearAllCache() {
  try {
    if (!isRedisConnected()) {
      console.warn('Redis not connected, cannot clear cache');
      return;
    }

    const redisClient = getRedisClient();
    await redisClient.flushDb();
    console.log('All cache entries cleared');
  } catch (error) {
    console.error('Error clearing cache:', error);
    incrementError();
    throw error;
  }
}

module.exports = {
  cacheMiddleware,
  generateCacheKey,
  cacheResponse,
  invalidateCache,
  clearAllCache
};
