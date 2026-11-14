const { Worker } = require('bullmq');
const { getRedisClient, isRedisAvailable } = require('../config/redis');
const Reminder = require('../models/Reminder');
const Notification = require('../models/Notification');
const logger = require('../utils/logger');

let reminderWorker = null;

const startReminderWorker = () => {
  const redis = getRedisClient();
  if (!redis || !isRedisAvailable()) {
    logger.info('[BullMQ Worker] Redis offline. In-memory cron checker will process active reminders.');
    return null;
  }

  try {
    reminderWorker = new Worker(
      'reminderQueue',
      async (job) => {
        logger.info(`[BullMQ Worker] Processing reminder job ${job.id}`);
        const { reminderId, userId } = job.data;

        const reminder = await Reminder.findById(reminderId);
        if (reminder && !reminder.isCompleted) {
          await Notification.create({
            userId,
            title: `Reminder: ${reminder.title}`,
            message: `Scheduled alert for ${reminder.type} is due now.`,
            type: 'reminder',
            actionUrl: '/jobs'
          });

          reminder.isCompleted = true;
          await reminder.save();
        }
      },
      { connection: redis }
    );

    reminderWorker.on('completed', (job) => {
      logger.info(`[BullMQ Worker] Job ${job.id} completed successfully.`);
    });

    reminderWorker.on('failed', (job, err) => {
      logger.error(`[BullMQ Worker] Job ${job?.id} failed: ${err.message}`);
    });

    return reminderWorker;
  } catch (err) {
    logger.warn(`[BullMQ Worker] Initialization failed: ${err.message}`);
    return null;
  }
};

module.exports = { startReminderWorker };
