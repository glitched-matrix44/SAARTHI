const Redis = require('ioredis');

let redisClient = null;
let isRedisAvailable = false;

const initRedis = () => {
  if (redisClient) return { redisClient, isRedisAvailable };

  const host = process.env.REDIS_HOST || '127.0.0.1';
  const port = parseInt(process.env.REDIS_PORT || '6379', 10);
  const password = process.env.REDIS_PASSWORD || undefined;

  try {
    redisClient = new Redis({
      host,
      port,
      password,
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      retryStrategy: () => null // don't loop endlessly if redis is not running
    });

    redisClient.on('connect', () => {
      isRedisAvailable = true;
      console.log('[Redis] Connected successfully.');
    });

    redisClient.on('error', (err) => {
      isRedisAvailable = false;
      // Suppress spammy connection refused logs in local dev without Redis
      if (err.code === 'ECONNREFUSED') {
        // silent fallback
      } else {
        console.warn(`[Redis Notice] ${err.message}`);
      }
    });

    redisClient.connect().catch(() => {
      isRedisAvailable = false;
      console.log('[Redis] Redis not reachable locally. Background queue operating in safe fallback mode.');
    });

  } catch (err) {
    isRedisAvailable = false;
    console.log('[Redis] Fallback to in-process memory queue.');
  }

  return { redisClient, isRedisAvailable: () => isRedisAvailable };
};

module.exports = { initRedis, getRedisClient: () => redisClient, isRedisAvailable: () => isRedisAvailable };
