const EmailIntegration = require('../models/EmailIntegration');
const CalendarEvent = require('../models/CalendarEvent');
const emailService = require('../services/emailService');
const calendarService = require('../services/calendarService');
const { successResponse, errorResponse } = require('../utils/responseHandler');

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
      lastSyncedAt: integration.lastSyncedAt,
      detectedEmails: integration.detectedEmails,
      upcomingEvents
    });
  } catch (error) {
    next(error);
  }
};

const scanGmail = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const result = await emailService.scanInboxForApplications(userId);
    return successResponse(res, 200, 'Inbox scan completed. New emails detected.', result);
  } catch (error) {
    next(error);
  }
};

const handleEmailStatusDecision = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { emailId, decision } = req.body; // decision: 'accept' or 'dismiss'

    if (!emailId || !decision) {
      return errorResponse(res, 400, 'Email ID and decision are required');
    }

    const result = await emailService.handleUserDecision(userId, emailId, decision);
    return successResponse(res, 200, 'User decision processed successfully', result);
  } catch (error) {
    next(error);
  }
};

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

const toggleGoogleConnect = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    let integration = await EmailIntegration.findOne({ userId });
    if (!integration) {
      integration = new EmailIntegration({ userId });
    }

    integration.googleConnected = !integration.googleConnected;
    if (integration.googleConnected) {
      integration.lastSyncedAt = new Date();
    }
    await integration.save();

    return successResponse(res, 200, `Google connection status toggled to ${integration.googleConnected}`, {
      googleConnected: integration.googleConnected
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getIntegrationStatus,
  scanGmail,
  handleEmailStatusDecision,
  createCalendarEvent,
  getCalendarEvents,
  toggleGoogleConnect
};
