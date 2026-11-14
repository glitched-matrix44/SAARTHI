const mongoose = require('mongoose');

const interviewRoleSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InterviewCompany',
      required: true,
      index: true
    },
    companyName: {
      type: String,
      required: true,
      trim: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    level: {
      type: String,
      enum: ['Entry', 'Mid-Level', 'Senior', 'Staff'],
      default: 'Mid-Level'
    },
    competencies: {
      technical: [{ type: String, trim: true }],
      behavioral: [{ type: String, trim: true }],
      dsa: [{ type: String, trim: true }],
      hr: [{ type: String, trim: true }]
    },
    difficultyDistribution: {
      easy: { type: Number, default: 20 },
      medium: { type: Number, default: 50 },
      hard: { type: Number, default: 30 }
    },
    description: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

interviewRoleSchema.index({ companyName: 1, title: 1 }, { unique: true });

module.exports = mongoose.model('InterviewRole', interviewRoleSchema);
