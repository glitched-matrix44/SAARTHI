const mongoose = require('mongoose');

const analyticsSnapshotSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    dateKey: {
      type: String,
      required: true // YYYY-MM-DD (UTC) to deduplicate snapshots within the same day
    },
    overallReadiness: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    resumeStrength: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    jobCompatibility: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    interviewPerformance: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    totalTracked: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

analyticsSnapshotSchema.index({ userId: 1, dateKey: 1 }, { unique: true });

module.exports = mongoose.model('AnalyticsSnapshot', analyticsSnapshotSchema);
