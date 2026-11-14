const mongoose = require('mongoose');

const coverLetterSchema = new mongoose.Schema(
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
    company: {
      type: String,
      required: true
    },
    jobTitle: {
      type: String,
      required: true
    },
    recipientName: {
      type: String,
      default: 'Hiring Manager'
    },
    tone: {
      type: String,
      enum: ['Professional', 'Enthusiastic', 'Executive', 'Creative'],
      default: 'Professional'
    },
    content: {
      type: String,
      required: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('CoverLetter', coverLetterSchema);
