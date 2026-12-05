const { getRedisClient, isAvailable } = require('../config/redis');

/**
 * Get a value from the cache
 * @param {string} key 
 * @returns {Promise<any|null>} parsed JSON object or null if not found/unavailable
 */
const getCache = async (key) => {
  if (!isAvailable()) return null;
  
  try {
    const client = getRedisClient();
    const data = await client.get(key);
    if (data) {
      return JSON.parse(data);
    }
    return null;
  } catch (error) {
    console.error(`Redis GET error for key ${key}:`, error.message);
    return null; // Fallback to DB
  }
};

/**
 * Set a value in the cache
 * @param {string} key 
 * @param {any} value - will be JSON stringified
 * @param {number} ttlSeconds - Time to live in seconds
 */
const setCache = async (key, value, ttlSeconds = 300) => {
  if (!isAvailable()) return;

  try {
    const client = getRedisClient();
    const stringValue = JSON.stringify(value);
    await client.setEx(key, ttlSeconds, stringValue);
  } catch (error) {
    console.error(`Redis SET error for key ${key}:`, error.message);
    // Ignore cache failure
  }
};

/**
 * Delete a specific key from the cache
 * @param {string} key 
 */
const deleteCache = async (key) => {
  if (!isAvailable()) return;

  try {
    const client = getRedisClient();
    await client.del(key);
  } catch (error) {
    console.error(`Redis DEL error for key ${key}:`, error.message);
  }
};

/**
 * Delete keys matching a pattern
 * NOTE: KEYS command can be slow in production for large datasets, 
 * but for this usecase (small cache) it is acceptable. A better 
 * approach for massive datasets is SCAN.
 * @param {string} pattern 
 */
const deleteByPattern = async (pattern) => {
  if (!isAvailable()) return;

  try {
    const client = getRedisClient();
    // Using keys() here for simplicity; consider scan() for huge redis instances
    const keys = await client.keys(pattern);
    if (keys.length > 0) {
      await client.del(keys);
    }
  } catch (error) {
    console.error(`Redis KEYS/DEL error for pattern ${pattern}:`, error.message);
  }
};

/**
 * Clear the entire cache for the current database
 */
const clearCache = async () => {
  if (!isAvailable()) return;

  try {
    const client = getRedisClient();
    await client.flushDb();
  } catch (error) {
    console.error(`Redis FLUSHDB error:`, error.message);
  }
};

module.exports = {
  getCache,
  setCache,
  deleteCache,
  deleteByPattern,
  clearCache
};
