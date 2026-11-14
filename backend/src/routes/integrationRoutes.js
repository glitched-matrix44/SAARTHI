const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  getIntegrationStatus,
  scanGmail,
  handleEmailStatusDecision,
  createCalendarEvent,
  getCalendarEvents,
  toggleGoogleConnect
} = require('../controllers/integrationController');

router.use(protect);

router.get('/status', getIntegrationStatus);
router.post('/toggle-connect', toggleGoogleConnect);
router.post('/gmail/scan', scanGmail);
router.post('/gmail/decision', handleEmailStatusDecision);
router.post('/calendar/events', createCalendarEvent);
router.get('/calendar/events', getCalendarEvents);

module.exports = router;
