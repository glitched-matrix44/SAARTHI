const jwt = require('jsonwebtoken');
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
    const oauthConfig = emailService.getGoogleConfig(req);

    return successResponse(res, 200, 'Integration status retrieved', {
      googleConnected: integration.googleConnected,
      googleEmail: integration.googleEmail || null,
      lastSyncedAt: integration.lastSyncedAt || null,
      detectedEmails: integration.detectedEmails || [],
      upcomingEvents,
      configured: oauthConfig.configured,
      // Keep alias for backward compatibility
      credentialsConfigured: oauthConfig.configured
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
    const config = emailService.getGoogleConfig(req);
    if (!config.configured) {
      return errorResponse(
        res,
        503,
        'Gmail sync is currently not configured on this server. You can still track applications and set manual reminders.'
      );
    }

    const userId = req.user.id || req.user._id;
    const authUrl = emailService.getAuthUrl(userId, req);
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
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  try {
    const { code, state, error: oauthError } = req.query;

    if (oauthError) {
      logger.warn(`Google OAuth denied by user: ${oauthError}`);
      return res.redirect(`${clientUrl}/notifications?gmail_error=${encodeURIComponent(oauthError)}`);
    }

    if (!code) {
      return res.redirect(`${clientUrl}/notifications?gmail_error=${encodeURIComponent('Missing authorization code from Google')}`);
    }

    let userId = req.user?.id || req.user?._id || null;
    let stateRedirectUri = null;
    if (!userId && state) {
      try {
        const decoded = jwt.verify(state, process.env.JWT_SECRET || 'applyiq_oauth_state_secret');
        if (decoded?.purpose === 'gmail_oauth' && decoded?.uid) {
          userId = decoded.uid;
          stateRedirectUri = decoded.redirectUri || null;
        }
      } catch (stateErr) {
        logger.warn(`Invalid OAuth state token: ${stateErr.message}`);
      }
    }

    if (!userId) {
      return res.redirect(
        `${clientUrl}/notifications?gmail_error=${encodeURIComponent('OAuth session expired or invalid. Please click Connect Gmail again.')}`
      );
    }

    const redirectUri = stateRedirectUri || emailService.resolveRedirectUri(req);
    const result = await emailService.handleOAuthCallback(userId, code, redirectUri);

    return res.redirect(
      `${clientUrl}/notifications?gmail_connected=true&email=${encodeURIComponent(result.email)}`
    );
  } catch (error) {
    logger.error(`Gmail OAuth callback error: ${error.message}`);
    return res.redirect(
      `${clientUrl}/notifications?gmail_error=${encodeURIComponent(error.message)}`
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
