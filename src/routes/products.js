const express = require('express');
const router = express.Router();
const { cacheMiddleware } = require('../middleware');
const {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
} = require('../controllers/productController');

// GET routes with caching (10 minutes TTL for products)
router.get('/', cacheMiddleware(600), getAllProducts);
router.get('/:id', cacheMiddleware(600), getProductById);

// POST, PUT, DELETE routes without caching
router.post('/', createProduct);
router.put('/:id', updateProduct);
router.delete('/:id', deleteProduct);

module.exports = router;
