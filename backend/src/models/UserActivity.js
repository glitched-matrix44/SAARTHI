const mongoose = require('mongoose');

const userActivitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    action: {
      type: String,
      required: true // e.g., 'APPLIED_JOB', 'STATUS_UPDATED', 'RESUME_ANALYZED', 'MOCK_INTERVIEW_COMPLETED'
    },
    description: {
      type: String,
      required: true
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true
  }
);

userActivitySchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('UserActivity', userActivitySchema);
