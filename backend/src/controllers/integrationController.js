const EmailIntegration = require('../models/EmailIntegration');
const CalendarEvent = require('../models/CalendarEvent');
const emailService = require('../services/emailService');
const calendarService = require('../services/calendarService');
const { successResponse, errorResponse } = require('../utils/responseHandler');
const logger = require('../utils/logger');

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/integrations/status
// Returns real connection state from DB — no fake toggles
// ─────────────────────────────────────────────────────────────────────────────
const getIntegrationStatus = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;

    let integration = await EmailIntegration.findOne({ userId });
    if (!integration) {
      integration = await EmailIntegration.create({
        userId,
        googleConnected: false,
        detectedEmails: []
      });
    }

    const upcomingEvents = await calendarService.getUpcomingEvents(userId);

    return successResponse(res, 200, 'Integration status retrieved', {
      googleConnected: integration.googleConnected,
      googleEmail: integration.googleEmail || null,
      lastSyncedAt: integration.lastSyncedAt || null,
      detectedEmails: integration.detectedEmails || [],
      upcomingEvents,
      // Surface whether credentials are configured so frontend can show helpful message
      credentialsConfigured: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/integrations/google/auth-url
// Returns the real Google OAuth consent screen URL — no credentials required yet
// ─────────────────────────────────────────────────────────────────────────────
const getGoogleAuthUrl = async (req, res, next) => {
  try {
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return errorResponse(
        res,
        503,
        'Google OAuth credentials are not configured on this server. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to your backend .env file.'
      );
    }

    const authUrl = emailService.getAuthUrl();
    return successResponse(res, 200, 'Google OAuth URL generated', { authUrl });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/integrations/google/callback
// Receives the OAuth code from Google and exchanges it for tokens
// ─────────────────────────────────────────────────────────────────────────────
const googleOAuthCallback = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const { code, error: oauthError } = req.query;

    if (oauthError) {
      logger.warn(`Google OAuth denied by user: ${oauthError}`);
      // Redirect to notifications page with error message
      return res.redirect(
        `${process.env.CLIENT_URL || 'http://localhost:5173'}/notifications?gmail_error=${encodeURIComponent(oauthError)}`
      );
    }

    if (!code) {
      return errorResponse(res, 400, 'Missing authorization code from Google');
    }

    if (!userId) {
      // If user not authenticated via header (e.g. OAuth redirect flow),
      // try to get userId from state param
      return errorResponse(
        res,
        401,
        'Authentication required. Use the /auth-url endpoint from an authenticated session.'
      );
    }

    const result = await emailService.handleOAuthCallback(userId, code);

    // Redirect to frontend notifications page with success indicator
    return res.redirect(
      `${process.env.CLIENT_URL || 'http://localhost:5173'}/notifications?gmail_connected=true&email=${encodeURIComponent(result.email)}`
    );
  } catch (error) {
    logger.error(`Gmail OAuth callback error: ${error.message}`);
    return res.redirect(
      `${process.env.CLIENT_URL || 'http://localhost:5173'}/notifications?gmail_error=${encodeURIComponent(error.message)}`
    );
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/integrations/google/disconnect
// Revokes OAuth tokens and clears the integration
// ─────────────────────────────────────────────────────────────────────────────
const disconnectGoogle = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const result = await emailService.disconnect(userId);
    return successResponse(res, 200, 'Google account disconnected successfully', result);
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/integrations/gmail/scan
// Scans real Gmail inbox using the Google API
// ─────────────────────────────────────────────────────────────────────────────
const scanGmail = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const result = await emailService.scanInboxForApplications(userId);

    if (!result.connected) {
      return errorResponse(res, 400, result.message || 'Gmail not connected');
    }

    return successResponse(
      res,
      200,
      `Gmail scan complete. ${result.newCount} new job emails detected.`,
      result
    );
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/integrations/gmail/decision
// Human-in-the-loop approval or dismiss of a detected email status update
// ─────────────────────────────────────────────────────────────────────────────
const handleEmailStatusDecision = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { emailId, decision } = req.body;

    if (!emailId || !decision) {
      return errorResponse(res, 400, 'Email ID and decision (accept|dismiss) are required');
    }
    if (!['accept', 'dismiss'].includes(decision)) {
      return errorResponse(res, 400, 'Decision must be "accept" or "dismiss"');
    }

    const result = await emailService.handleUserDecision(userId, emailId, decision);
    return successResponse(res, 200, `Email ${decision === 'accept' ? 'approved and applied' : 'dismissed'}`, result);
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// Calendar endpoints (unchanged functionality)
// ─────────────────────────────────────────────────────────────────────────────
const createCalendarEvent = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const event = await calendarService.createInterviewEvent(userId, req.body);
    return successResponse(res, 201, 'Calendar interview event created', event);
  } catch (error) {
    next(error);
  }
};

const getCalendarEvents = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const events = await calendarService.getUpcomingEvents(userId);
    return successResponse(res, 200, 'Calendar events retrieved', events);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getIntegrationStatus,
  getGoogleAuthUrl,
  googleOAuthCallback,
  disconnectGoogle,
  scanGmail,
  handleEmailStatusDecision,
  createCalendarEvent,
  getCalendarEvents
};
