const { Queue } = require('bullmq');
const { getRedisClient, isRedisAvailable } = require('../config/redis');
const logger = require('../utils/logger');

let reminderQueue = null;

const getReminderQueue = () => {
  if (reminderQueue) return reminderQueue;

  const redis = getRedisClient();
  if (redis && isRedisAvailable()) {
    try {
      reminderQueue = new Queue('reminderQueue', {
        connection: redis
      });
      logger.info('[BullMQ] reminderQueue initialized with Redis connection.');
    } catch (err) {
      logger.warn(`[BullMQ] Failed to bind queue to Redis: ${err.message}`);
    }
  }

  return reminderQueue;
};

module.exports = { getReminderQueue };
