const mongoose = require('mongoose');

const resumeVersionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    originalResumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      required: true
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobApplication',
      default: null
    },
    versionName: {
      type: String,
      required: true
    },
    targetRole: {
      type: String,
      default: ''
    },
    optimizedSummary: {
      type: String,
      default: ''
    },
    optimizedExperience: [
      {
        company: String,
        role: String,
        originalBullets: [String],
        tailoredBullets: [String]
      }
    ],
    highlightedKeywords: [String],
    filePath: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('ResumeVersion', resumeVersionSchema);
