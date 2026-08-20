const express = require('express');
const router = express.Router();

const usersRouter = require('./users');
const productsRouter = require('./products');
const cacheRouter = require('./cache');

// Mount route modules
router.use('/users', usersRouter);
router.use('/products', productsRouter);
router.use('/cache', cacheRouter);

// Health check endpoint (no caching)
router.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
