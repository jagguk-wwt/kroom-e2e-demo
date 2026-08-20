const { getRedisClient, isRedisConnected, getMetrics } = require('../config/redis');
const { clearAllCache } = require('../middleware');

/**
 * Get cache statistics and metrics
 */
async function getCacheStats(req, res) {
  try {
    if (!isRedisConnected()) {
      return res.status(503).json({
        success: false,
        error: 'Redis not connected',
        connected: false
      });
    }

    const redisClient = getRedisClient();
    const metrics = getMetrics();
    
    // Get Redis info
    const info = await redisClient.info('memory');
    const dbSize = await redisClient.dbSize();
    
    // Parse memory info
    const memoryInfo = {};
    info.split('\r\n').forEach(line => {
      if (line.includes(':')) {
        const [key, value] = line.split(':');
        memoryInfo[key] = value;
      }
    });
    
    // Calculate hit rate
    const totalRequests = metrics.hits + metrics.misses;
    const hitRate = totalRequests > 0 ? (metrics.hits / totalRequests * 100).toFixed(2) : 0;
    const missRate = totalRequests > 0 ? (metrics.misses / totalRequests * 100).toFixed(2) : 0;
    
    res.json({
      success: true,
      connected: true,
      metrics: {
        hits: metrics.hits,
        misses: metrics.misses,
        errors: metrics.errors,
        totalRequests,
        hitRate: `${hitRate}%`,
        missRate: `${missRate}%`
      },
      redis: {
        keysCount: dbSize,
        usedMemory: memoryInfo.used_memory_human || 'N/A',
        usedMemoryPeak: memoryInfo.used_memory_peak_human || 'N/A',
        memoryFragmentationRatio: memoryInfo.mem_fragmentation_ratio || 'N/A'
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting cache stats:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

/**
 * Get all cache keys
 */
async function getCacheKeys(req, res) {
  try {
    if (!isRedisConnected()) {
      return res.status(503).json({
        success: false,
        error: 'Redis not connected'
      });
    }

    const redisClient = getRedisClient();
    const pattern = req.query.pattern || 'cache:*';
    const keys = await redisClient.keys(pattern);
    
    // Get TTL for each key
    const keysWithTTL = await Promise.all(
      keys.map(async (key) => {
        const ttl = await redisClient.ttl(key);
        return { key, ttl: ttl > 0 ? ttl : 'no expiry' };
      })
    );
    
    res.json({
      success: true,
      count: keys.length,
      pattern,
      keys: keysWithTTL,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting cache keys:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

/**
 * Get specific cache entry
 */
async function getCacheEntry(req, res) {
  try {
    if (!isRedisConnected()) {
      return res.status(503).json({
        success: false,
        error: 'Redis not connected'
      });
    }

    const { key } = req.params;
    const redisClient = getRedisClient();
    
    const value = await redisClient.get(key);
    const ttl = await redisClient.ttl(key);
    
    if (!value) {
      return res.status(404).json({
        success: false,
        error: 'Cache entry not found'
      });
    }
    
    res.json({
      success: true,
      key,
      value: JSON.parse(value),
      ttl: ttl > 0 ? ttl : 'no expiry',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting cache entry:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

/**
 * Clear all cache
 */
async function clearCache(req, res) {
  try {
    if (!isRedisConnected()) {
      return res.status(503).json({
        success: false,
        error: 'Redis not connected'
      });
    }

    await clearAllCache();
    
    res.json({
      success: true,
      message: 'All cache entries cleared',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error clearing cache:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

/**
 * Get cache health status
 */
async function getCacheHealth(req, res) {
  try {
    const connected = isRedisConnected();
    const metrics = getMetrics();
    
    const status = connected ? 'healthy' : 'unhealthy';
    const statusCode = connected ? 200 : 503;
    
    res.status(statusCode).json({
      success: connected,
      status,
      connected,
      metrics: {
        hits: metrics.hits,
        misses: metrics.misses,
        errors: metrics.errors
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error checking cache health:', error);
    res.status(500).json({
      success: false,
      status: 'error',
      error: error.message
    });
  }
}

module.exports = {
  getCacheStats,
  getCacheKeys,
  getCacheEntry,
  clearCache,
  getCacheHealth
};
