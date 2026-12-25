const mongoose = require('mongoose');

const resumeAnalysisSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      required: true,
      index: true
    },
    overallScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    atsScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    sectionScores: {
      contact: { type: Number, default: 0 },
      education: { type: Number, default: 0 },
      skills: { type: Number, default: 0 },
      experience: { type: Number, default: 0 },
      formatting: { type: Number, default: 0 }
    },
    missingSections: [String],
    weakBulletPoints: [
      {
        original: String,
        critique: String,
        suggestion: String
      }
    ],
    certificationsAudit: [
      {
        title: String,
        hasIssuer: Boolean,
        issuer: String,
        hasDate: Boolean,
        date: String,
        hasScore: Boolean,
        score: String,
        hasLink: Boolean,
        link: String,
        missing: [String],
        suggestion: String
      }
    ],
    detectedSkills: [String],
    recommendations: [String]
  },
  {
    timestamps: true
  }
);

resumeAnalysisSchema.index({ resumeId: 1, createdAt: -1 });

module.exports = mongoose.model('ResumeAnalysis', resumeAnalysisSchema);
