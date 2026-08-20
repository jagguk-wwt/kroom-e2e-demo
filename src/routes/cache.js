const express = require('express');
const router = express.Router();
const {
  getCacheStats,
  getCacheKeys,
  getCacheEntry,
  clearCache,
  getCacheHealth
} = require('../controllers/cacheController');

// Cache monitoring endpoints
router.get('/stats', getCacheStats);
router.get('/health', getCacheHealth);
router.get('/keys', getCacheKeys);
router.get('/entry/:key', getCacheEntry);

// Cache management endpoints
router.delete('/clear', clearCache);

module.exports = router;
