const cron = require('node-cron');
const Reminder = require('../models/Reminder');
const Notification = require('../models/Notification');
const { getReminderQueue } = require('../queues/reminderQueue');
const logger = require('../utils/logger');

const reminderScheduler = {
  // Schedule a reminder
  scheduleReminder: async (reminder) => {
    const queue = getReminderQueue();
    const delay = Math.max(0, new Date(reminder.dueDate).getTime() - Date.now());

    if (queue) {
      try {
        const job = await queue.add(
          'sendReminder',
          { reminderId: reminder._id.toString(), userId: reminder.userId.toString() },
          { delay }
        );
        reminder.bullJobId = job.id;
        await reminder.save();
        return job.id;
      } catch (err) {
        logger.warn(`BullMQ queue add failed: ${err.message}. Retaining in DB for cron processing.`);
      }
    }
    return null;
  },

  // Start in-memory background cron runner (runs every minute)
  initCronScheduler: () => {
    logger.info('[Scheduler] Initializing fallback background reminder cron runner.');
    cron.schedule('* * * * *', async () => {
      try {
        const now = new Date();
        const dueReminders = await Reminder.find({
          dueDate: { $lte: now },
          isCompleted: false
        });

        for (const rem of dueReminders) {
          await Notification.create({
            userId: rem.userId,
            title: `Reminder: ${rem.title}`,
            message: `Scheduled ${rem.type} reminder has arrived.`,
            type: 'reminder',
            actionUrl: '/jobs'
          });

          rem.isCompleted = true;
          await rem.save();
          logger.info(`[Scheduler Cron] Delivered notification for reminder: ${rem.title}`);
        }
      } catch (err) {
        // Ignore DB connection errors if disconnected
      }
    });
  }
};

module.exports = reminderScheduler;
