const { invalidateCache } = require('../middleware');

// In-memory data store (simulating a database)
let products = [
  { id: 1, name: 'Laptop', price: 999.99, category: 'electronics', stock: 50 },
  { id: 2, name: 'Mouse', price: 29.99, category: 'electronics', stock: 200 },
  { id: 3, name: 'Desk Chair', price: 199.99, category: 'furniture', stock: 30 },
  { id: 4, name: 'Monitor', price: 299.99, category: 'electronics', stock: 75 }
];

let nextProductId = 5;

/**
 * Get all products
 */
async function getAllProducts(req, res) {
  try {
    // Simulate database delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const { category, minPrice, maxPrice } = req.query;
    let filteredProducts = products;
    
    if (category) {
      filteredProducts = filteredProducts.filter(p => p.category === category);
    }
    
    if (minPrice) {
      filteredProducts = filteredProducts.filter(p => p.price >= parseFloat(minPrice));
    }
    
    if (maxPrice) {
      filteredProducts = filteredProducts.filter(p => p.price <= parseFloat(maxPrice));
    }
    
    res.json({
      success: true,
      count: filteredProducts.length,
      data: filteredProducts,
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
 * Get product by ID
 */
async function getProductById(req, res) {
  try {
    // Simulate database delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const productId = parseInt(req.params.id);
    const product = products.find(p => p.id === productId);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'Product not found'
      });
    }
    
    res.json({
      success: true,
      data: product,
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
 * Create new product
 * Invalidates all product list caches
 */
async function createProduct(req, res) {
  try {
    const { name, price, category, stock = 0 } = req.body;
    
    if (!name || !price || !category) {
      return res.status(400).json({
        success: false,
        error: 'Name, price, and category are required'
      });
    }
    
    const newProduct = {
      id: nextProductId++,
      name,
      price: parseFloat(price),
      category,
      stock: parseInt(stock)
    };
    
    products.push(newProduct);
    
    // Invalidate all product list caches (all query variations)
    const invalidatedCount = await invalidateCache('cache:GET:/api/products:*');
    console.log(`Cache invalidated: ${invalidatedCount} entries for product lists`);
    
    res.status(201).json({
      success: true,
      data: newProduct,
      message: 'Product created successfully',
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
 * Update product
 * Invalidates specific product cache and all product list caches
 */
async function updateProduct(req, res) {
  try {
    const productId = parseInt(req.params.id);
    const { name, price, category, stock } = req.body;
    
    const productIndex = products.findIndex(p => p.id === productId);
    
    if (productIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Product not found'
      });
    }
    
    if (name) products[productIndex].name = name;
    if (price) products[productIndex].price = parseFloat(price);
    if (category) products[productIndex].category = category;
    if (stock !== undefined) products[productIndex].stock = parseInt(stock);
    
    // Invalidate specific product cache and all product list caches
    const specificProductPattern = `cache:GET:/api/products/${productId}:*`;
    const allProductsPattern = 'cache:GET:/api/products:*';
    
    const specificCount = await invalidateCache(specificProductPattern);
    const listCount = await invalidateCache(allProductsPattern);
    const totalInvalidated = specificCount + listCount;
    
    console.log(`Cache invalidated: ${totalInvalidated} entries (${specificCount} specific, ${listCount} lists)`);
    
    res.json({
      success: true,
      data: products[productIndex],
      message: 'Product updated successfully',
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
 * Delete product
 * Invalidates specific product cache and all product list caches
 */
async function deleteProduct(req, res) {
  try {
    const productId = parseInt(req.params.id);
    const productIndex = products.findIndex(p => p.id === productId);
    
    if (productIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Product not found'
      });
    }
    
    const deletedProduct = products.splice(productIndex, 1)[0];
    
    // Invalidate specific product cache and all product list caches
    const specificProductPattern = `cache:GET:/api/products/${productId}:*`;
    const allProductsPattern = 'cache:GET:/api/products:*';
    
    const specificCount = await invalidateCache(specificProductPattern);
    const listCount = await invalidateCache(allProductsPattern);
    const totalInvalidated = specificCount + listCount;
    
    console.log(`Cache invalidated: ${totalInvalidated} entries (${specificCount} specific, ${listCount} lists)`);
    
    res.json({
      success: true,
      data: deletedProduct,
      message: 'Product deleted successfully',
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
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
};
