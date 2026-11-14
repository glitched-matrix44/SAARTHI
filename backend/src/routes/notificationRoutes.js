const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  getReminders,
  createReminder,
  deleteReminder
} = require('../controllers/notificationController');

router.use(protect);

router.get('/', getNotifications);
router.patch('/read-all', markAllAsRead);
router.patch('/:id/read', markAsRead);
router.delete('/:id', deleteNotification);

// Reminders
router.get('/reminders', getReminders);
router.post('/reminders', createReminder);
router.delete('/reminders/:id', deleteReminder);

module.exports = router;
