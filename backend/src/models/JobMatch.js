const mongoose = require('mongoose');

const jobMatchSchema = new mongoose.Schema(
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
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobApplication',
      default: null
    },
    jobTitle: {
      type: String,
      required: true
    },
    jobDescription: {
      type: String,
      required: true
    },
    overallMatchScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    breakdown: {
      technicalSkillScore: { type: Number, default: 0 },
      experienceRelevanceScore: { type: Number, default: 0 },
      educationScore: { type: Number, default: 0 },
      keywordMatchScore: { type: Number, default: 0 },
      semanticSimilarity: { type: Number, default: 0 }
    },
    matchedSkills: [String],
    missingSkills: [String],
    keywordGaps: [String],
    explanation: {
      type: String,
      default: ''
    },
    recommendations: [String]
  },
  {
    timestamps: true
  }
);

jobMatchSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('JobMatch', jobMatchSchema);
