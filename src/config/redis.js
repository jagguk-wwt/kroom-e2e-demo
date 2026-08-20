const redis = require('redis');
const config = require('./index');

let redisClient = null;
let isConnected = false;

// Cache metrics
const metrics = {
  hits: 0,
  misses: 0,
  errors: 0
};

async function initRedisClient() {
  if (redisClient) {
    return redisClient;
  }

  try {
    redisClient = redis.createClient({
      socket: {
        host: config.redis.host,
        port: config.redis.port,
        reconnectStrategy: config.redis.retryStrategy
      },
      password: config.redis.password,
      database: config.redis.db
    });

    redisClient.on('error', (err) => {
      console.error('Redis Client Error:', err);
      isConnected = false;
      metrics.errors++;
    });

    redisClient.on('connect', () => {
      console.log('Redis Client Connected');
      isConnected = true;
    });

    redisClient.on('ready', () => {
      console.log('Redis Client Ready');
      isConnected = true;
    });

    redisClient.on('end', () => {
      console.log('Redis Client Disconnected');
      isConnected = false;
    });

    await redisClient.connect();
    return redisClient;
  } catch (error) {
    console.error('Failed to initialize Redis client:', error);
    metrics.errors++;
    throw error;
  }
}

function getRedisClient() {
  return redisClient;
}

function isRedisConnected() {
  return isConnected && redisClient && redisClient.isOpen;
}

function getMetrics() {
  return { ...metrics };
}

function incrementHit() {
  metrics.hits++;
}

function incrementMiss() {
  metrics.misses++;
}

function incrementError() {
  metrics.errors++;
}

async function closeRedisClient() {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    isConnected = false;
  }
}

module.exports = {
  initRedisClient,
  getRedisClient,
  isRedisConnected,
  getMetrics,
  incrementHit,
  incrementMiss,
  incrementError,
  closeRedisClient
};
