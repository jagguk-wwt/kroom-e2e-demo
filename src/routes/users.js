const express = require('express');
const router = express.Router();
const { cacheMiddleware } = require('../middleware');
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
} = require('../controllers/userController');

// GET routes with caching (5 minutes TTL)
router.get('/', cacheMiddleware(300), getAllUsers);
router.get('/:id', cacheMiddleware(300), getUserById);

// POST, PUT, DELETE routes without caching
router.post('/', createUser);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);

module.exports = router;
