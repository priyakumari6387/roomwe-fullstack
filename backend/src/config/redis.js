const { createClient } = require('redis');

// Redis client instance
let redisClient = null;
let isRedisAvailable = false;

const initRedis = async () => {
  // Use existing redis server, typically on localhost:6379
  const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

  redisClient = createClient({
    url: redisUrl,
    socket: {
      reconnectStrategy: (retries) => {
        // Try to reconnect up to 5 times, then wait 5 seconds between retries
        if (retries > 5) {
          return 5000;
        }
        return Math.min(retries * 100, 3000);
      }
    }
  });

  redisClient.on('error', (err) => {
    // Only log the first time it becomes unavailable to avoid log spam
    if (isRedisAvailable) {
      console.error('Redis connection error:', err.message);
      isRedisAvailable = false;
    }
  });

  redisClient.on('connect', () => {
    isRedisAvailable = true;
    console.log('Connected to Redis');
  });

  redisClient.on('reconnecting', () => {
    isRedisAvailable = false;
  });

  redisClient.on('ready', () => {
    isRedisAvailable = true;
  });

  try {
    await redisClient.connect();
  } catch (err) {
    console.error('Initial Redis connection failed:', err.message);
    // Application continues running through PostgreSQL
    isRedisAvailable = false;
  }
};

const getRedisClient = () => redisClient;
const isAvailable = () => isRedisAvailable;

module.exports = {
  initRedis,
  getRedisClient,
  isAvailable
};
