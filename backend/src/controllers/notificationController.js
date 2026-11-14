const Notification = require('../models/Notification');
const Reminder = require('../models/Reminder');
const reminderScheduler = require('../services/reminderScheduler');
const { successResponse, errorResponse } = require('../utils/responseHandler');

const getNotifications = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const notifications = await Notification.find({ userId })
      .sort({ createdAt: -1 })
      .limit(50);

    const unreadCount = await Notification.countDocuments({ userId, read: false });

    return successResponse(res, 200, 'Notifications retrieved', notifications, { unreadCount });
  } catch (error) {
    next(error);
  }
};

const markAsRead = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId },
      { read: true },
      { new: true }
    );

    if (!notification) return errorResponse(res, 404, 'Notification not found');
    return successResponse(res, 200, 'Notification marked as read', notification);
  } catch (error) {
    next(error);
  }
};

const markAllAsRead = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    await Notification.updateMany({ userId, read: false }, { read: true });
    return successResponse(res, 200, 'All notifications marked as read');
  } catch (error) {
    next(error);
  }
};

const deleteNotification = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    await Notification.findOneAndDelete({ _id: req.params.id, userId });
    return successResponse(res, 200, 'Notification deleted');
  } catch (error) {
    next(error);
  }
};

// Reminders
const getReminders = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const reminders = await Reminder.find({ userId })
      .populate('jobId', 'company title')
      .sort({ dueDate: 1 });

    return successResponse(res, 200, 'Reminders retrieved', reminders);
  } catch (error) {
    next(error);
  }
};

const createReminder = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { jobId, title, dueDate, type } = req.body;

    if (!title || !dueDate) {
      return errorResponse(res, 400, 'Title and due date are required');
    }

    const reminder = await Reminder.create({
      userId,
      jobId: jobId || null,
      title,
      dueDate: new Date(dueDate),
      type: type || 'custom'
    });

    // Schedule in background queue or cron
    await reminderScheduler.scheduleReminder(reminder);

    return successResponse(res, 201, 'Reminder created and scheduled', reminder);
  } catch (error) {
    next(error);
  }
};

const deleteReminder = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    await Reminder.findOneAndDelete({ _id: req.params.id, userId });
    return successResponse(res, 200, 'Reminder cancelled');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  getReminders,
  createReminder,
  deleteReminder
};
