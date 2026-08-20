const { invalidateCache } = require('../middleware');

// In-memory data store (simulating a database)
let users = [
  { id: 1, name: 'John Doe', email: 'john@example.com', role: 'admin' },
  { id: 2, name: 'Jane Smith', email: 'jane@example.com', role: 'user' },
  { id: 3, name: 'Bob Johnson', email: 'bob@example.com', role: 'user' }
];

let nextUserId = 4;

/**
 * Get all users
 */
async function getAllUsers(req, res) {
  try {
    // Simulate database delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const { role } = req.query;
    let filteredUsers = users;
    
    if (role) {
      filteredUsers = users.filter(u => u.role === role);
    }
    
    res.json({
      success: true,
      count: filteredUsers.length,
      data: filteredUsers,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

/**
 * Get user by ID
 */
async function getUserById(req, res) {
  try {
    // Simulate database delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const userId = parseInt(req.params.id);
    const user = users.find(u => u.id === userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    res.json({
      success: true,
      data: user,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

/**
 * Create new user
 * Invalidates all user list caches
 */
async function createUser(req, res) {
  try {
    const { name, email, role = 'user' } = req.body;
    
    if (!name || !email) {
      return res.status(400).json({
        success: false,
        error: 'Name and email are required'
      });
    }
    
    const newUser = {
      id: nextUserId++,
      name,
      email,
      role
    };
    
    users.push(newUser);
    
    // Invalidate all user list caches (all query variations)
    const invalidatedCount = await invalidateCache('cache:GET:/api/users:*');
    console.log(`Cache invalidated: ${invalidatedCount} entries for user lists`);
    
    res.status(201).json({
      success: true,
      data: newUser,
      message: 'User created successfully',
      cacheInvalidated: invalidatedCount
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

/**
 * Update user
 * Invalidates specific user cache and all user list caches
 */
async function updateUser(req, res) {
  try {
    const userId = parseInt(req.params.id);
    const { name, email, role } = req.body;
    
    const userIndex = users.findIndex(u => u.id === userId);
    
    if (userIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    if (name) users[userIndex].name = name;
    if (email) users[userIndex].email = email;
    if (role) users[userIndex].role = role;
    
    // Invalidate specific user cache and all user list caches
    const specificUserPattern = `cache:GET:/api/users/${userId}:*`;
    const allUsersPattern = 'cache:GET:/api/users:*';
    
    const specificCount = await invalidateCache(specificUserPattern);
    const listCount = await invalidateCache(allUsersPattern);
    const totalInvalidated = specificCount + listCount;
    
    console.log(`Cache invalidated: ${totalInvalidated} entries (${specificCount} specific, ${listCount} lists)`);
    
    res.json({
      success: true,
      data: users[userIndex],
      message: 'User updated successfully',
      cacheInvalidated: totalInvalidated
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

/**
 * Delete user
 * Invalidates specific user cache and all user list caches
 */
async function deleteUser(req, res) {
  try {
    const userId = parseInt(req.params.id);
    const userIndex = users.findIndex(u => u.id === userId);
    
    if (userIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    const deletedUser = users.splice(userIndex, 1)[0];
    
    // Invalidate specific user cache and all user list caches
    const specificUserPattern = `cache:GET:/api/users/${userId}:*`;
    const allUsersPattern = 'cache:GET:/api/users:*';
    
    const specificCount = await invalidateCache(specificUserPattern);
    const listCount = await invalidateCache(allUsersPattern);
    const totalInvalidated = specificCount + listCount;
    
    console.log(`Cache invalidated: ${totalInvalidated} entries (${specificCount} specific, ${listCount} lists)`);
    
    res.json({
      success: true,
      data: deletedUser,
      message: 'User deleted successfully',
      cacheInvalidated: totalInvalidated
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
}

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
};
