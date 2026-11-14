const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  getIntegrationStatus,
  getGoogleAuthUrl,
  googleOAuthCallback,
  disconnectGoogle,
  scanGmail,
  handleEmailStatusDecision,
  createCalendarEvent,
  getCalendarEvents
} = require('../controllers/integrationController');

// All routes require authentication
router.use(protect);

// Integration status (connected/disconnected + detected emails)
router.get('/status', getIntegrationStatus);

// Google OAuth flow
router.get('/google/auth-url', getGoogleAuthUrl);
router.get('/google/callback', googleOAuthCallback);   // Google redirects here after consent
router.post('/google/disconnect', disconnectGoogle);

// Gmail scanning (requires connected Google account)
router.post('/gmail/scan', scanGmail);
router.post('/gmail/decision', handleEmailStatusDecision);

// Calendar
router.post('/calendar/events', createCalendarEvent);
router.get('/calendar/events', getCalendarEvents);

module.exports = router;
