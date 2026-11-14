const mongoose = require('mongoose');

const calendarEventSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobApplication',
      default: null
    },
    googleEventId: {
      type: String,
      default: null
    },
    title: {
      type: String,
      required: true
    },
    description: String,
    startTime: {
      type: Date,
      required: true,
      index: true
    },
    endTime: {
      type: Date,
      required: true
    },
    location: String,
    meetLink: String
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('CalendarEvent', calendarEventSchema);
