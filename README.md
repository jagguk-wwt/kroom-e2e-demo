# kroom-e2e-demo

Scratch repo for Kroom E2E testing with Redis caching implementation.

## Features

- **Redis Caching**: Automatic caching of GET requests with configurable TTL
- **Cache Invalidation**: Automatic cache clearing on data mutations (POST/PUT/DELETE)
- **Cache Monitoring**: Comprehensive metrics and monitoring endpoints
- **RESTful API**: Full CRUD operations for Users and Products
- **Cache Transparency**: Cached responses include `_cached` flag

## Prerequisites

- Node.js (v14 or higher)
- Redis server running locally or remotely

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd kroom-e2e-demo
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

4. Configure environment variables in `.env`:
```env
PORT=3000
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
CACHE_ENABLED=true
CACHE_TTL=300
```

## Running the Application

### Development mode (with auto-reload):
```bash
npm run dev
```

### Production mode:
```bash
npm start
```

The server will start on `http://localhost:3000` (or the port specified in `.env`).

## API Endpoints

### Root
- `GET /` - API information and available endpoints

### Health Check
- `GET /api/health` - Application health status

### Users API
- `GET /api/users` - Get all users (cached for 5 minutes)
  - Query params: `?role=admin` or `?role=user`
- `GET /api/users/:id` - Get user by ID (cached for 5 minutes)
- `POST /api/users` - Create new user (invalidates user list cache)
  - Body: `{ "name": "string", "email": "string", "role": "string" }`
- `PUT /api/users/:id` - Update user (invalidates specific user and list caches)
  - Body: `{ "name": "string", "email": "string", "role": "string" }`
- `DELETE /api/users/:id` - Delete user (invalidates specific user and list caches)

### Products API
- `GET /api/products` - Get all products (cached for 10 minutes)
  - Query params: `?category=electronics`, `?minPrice=100`, `?maxPrice=500`
- `GET /api/products/:id` - Get product by ID (cached for 10 minutes)
- `POST /api/products` - Create new product (invalidates product list cache)
  - Body: `{ "name": "string", "price": number, "category": "string", "stock": number }`
- `PUT /api/products/:id` - Update product (invalidates specific product and list caches)
  - Body: `{ "name": "string", "price": number, "category": "string", "stock": number }`
- `DELETE /api/products/:id` - Delete product (invalidates specific product and list caches)

### Cache Monitoring & Management
- `GET /api/cache/stats` - Get cache statistics (hit/miss rates, memory usage)
- `GET /api/cache/health` - Get cache health status
- `GET /api/cache/keys` - Get all cache keys
  - Query params: `?pattern=cache:*` (optional)
- `GET /api/cache/entry/:key` - Get specific cache entry by key
- `DELETE /api/cache/clear` - Clear all cache entries

## Cache Behavior

### Caching Strategy
- **GET requests**: Automatically cached with configurable TTL
- **POST/PUT/DELETE requests**: Not cached, trigger cache invalidation

### Cache Keys
Cache keys are generated based on:
- HTTP method
- Request path
- Query parameters
- User ID (if authenticated)

Format: `cache:GET:/api/users:{"role":"admin"}:anonymous`

### Cache Invalidation
- **POST (Create)**: Invalidates all list caches for the resource
- **PUT (Update)**: Invalidates specific resource cache + all list caches
- **DELETE**: Invalidates specific resource cache + all list caches

### Cache Transparency
Cached responses include additional fields:
- `_cached: true` - Indicates response came from cache
- `_cacheKey: "..."` - Shows the cache key used

## Example Usage

### Create a user:
```bash
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Alice","email":"alice@example.com","role":"user"}'
```

### Get all users (first call - cache miss):
```bash
curl http://localhost:3000/api/users
```

### Get all users (second call - cache hit):
```bash
curl http://localhost:3000/api/users
# Response will include "_cached": true
```

### View cache statistics:
```bash
curl http://localhost:3000/api/cache/stats
```

### Clear all cache:
```bash
curl -X DELETE http://localhost:3000/api/cache/clear
```

## Cache Metrics

The `/api/cache/stats` endpoint provides:
- **hits**: Number of cache hits
- **misses**: Number of cache misses
- **errors**: Number of cache errors
- **hitRate**: Percentage of requests served from cache
- **missRate**: Percentage of requests that missed cache
- **keysCount**: Total number of keys in Redis
- **usedMemory**: Current memory usage
- **usedMemoryPeak**: Peak memory usage
- **memoryFragmentationRatio**: Memory fragmentation ratio

## Architecture

```
src/
├── config/
│   ├── index.js          # Configuration management
│   └── redis.js          # Redis client initialization
├── controllers/
│   ├── userController.js    # User CRUD operations
│   ├── productController.js # Product CRUD operations
│   └── cacheController.js   # Cache monitoring
├── middleware/
│   ├── cache.js          # Cache middleware
│   └── index.js          # Middleware exports
├── routes/
│   ├── users.js          # User routes
│   ├── products.js       # Product routes
│   ├── cache.js          # Cache routes
│   └── index.js          # Route aggregation
└── index.js              # Application entry point
```

## Error Handling

- If Redis is not connected, requests proceed without caching
- Cache errors are logged but don't break the application
- All errors return appropriate HTTP status codes and JSON responses

## License

ISC
