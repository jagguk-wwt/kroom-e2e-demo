require('dotenv').config();

module.exports = {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    db: process.env.REDIS_DB || 0,
    retryStrategy: (times) => {
      const delay = Math.min(times * 50, 2000);
      return delay;
    }
  },
  cache: {
    defaultTTL: parseInt(process.env.CACHE_TTL) || 300, // 5 minutes default
    enabled: process.env.CACHE_ENABLED !== 'false'
  },
  server: {
    port: process.env.PORT || 3000
  }
};
