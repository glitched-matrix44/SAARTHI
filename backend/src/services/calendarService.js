const CalendarEvent = require('../models/CalendarEvent');
const logger = require('../utils/logger');

const calendarService = {
  // Create or sync interview calendar event
  createInterviewEvent: async (userId, eventData) => {
    try {
      const { jobId, title, description, startTime, endTime, location, meetLink } = eventData;

      const event = await CalendarEvent.create({
        userId,
        jobId,
        title,
        description,
        startTime,
        endTime,
        location,
        meetLink
      });

      logger.info(`Calendar event created: ${title} for user ${userId}`);
      return event;
    } catch (err) {
      logger.error(`Error creating calendar event: ${err.message}`);
      throw err;
    }
  },

  // Get upcoming calendar events
  getUpcomingEvents: async (userId) => {
    try {
      return await CalendarEvent.find({
        userId,
        startTime: { $gte: new Date() }
      })
        .populate('jobId', 'company title')
        .sort({ startTime: 1 })
        .limit(10);
    } catch (err) {
      logger.error(`Error fetching calendar events: ${err.message}`);
      return [];
    }
  }
};

module.exports = calendarService;
