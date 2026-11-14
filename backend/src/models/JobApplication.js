const mongoose = require('mongoose');

const jobApplicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      index: true
    },
    description: {
      type: String,
      default: ''
    },
    jobUrl: {
      type: String,
      default: '',
      trim: true
    },
    urlVerification: {
      status: {
        type: String,
        enum: ['unverified', 'verified_job', 'unrelated_page', 'expired_or_removed', 'unreachable', 'blocked_ssrf', 'invalid_format'],
        default: 'unverified'
      },
      message: { type: String, default: '' },
      verifiedAt: { type: Date, default: null },
      httpStatus: { type: Number, default: null }
    },
    salaryMin: {
      type: Number,
      default: 0
    },
    salaryMax: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      default: 'USD'
    },
    location: {
      type: String,
      default: 'Remote'
    },
    employmentType: {
      type: String,
      enum: ['full-time', 'part-time', 'contract', 'internship', 'freelance'],
      default: 'full-time'
    },
    applicationSource: {
      type: String,
      enum: ['LinkedIn', 'Indeed', 'Company Website', 'Referral', 'Glassdoor', 'Other'],
      default: 'LinkedIn'
    },
    status: {
      type: String,
      enum: ['Saved', 'Applied', 'Assessment', 'Interviewing', 'Offered', 'Rejected', 'Withdrawn'],
      default: 'Saved',
      index: true
    },
    appliedDate: {
      type: Date,
      default: Date.now
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      default: null
    },
    notes: {
      type: String,
      default: ''
    },
    contactName: {
      type: String,
      default: ''
    },
    contactEmail: {
      type: String,
      default: ''
    },
    order: {
      type: Number,
      default: 0
    },
    statusHistory: [
      {
        status: {
          type: String,
          enum: ['Saved', 'Applied', 'Assessment', 'Interviewing', 'Offered', 'Rejected', 'Withdrawn'],
          required: true
        },
        changedAt: {
          type: Date,
          default: Date.now
        },
        note: {
          type: String,
          default: ''
        }
      }
    ]
  },
  {
    timestamps: true
  }
);

// Pre-save hook: automatically manage statusHistory
jobApplicationSchema.pre('save', function (next) {
  if (this.isNew) {
    if (!this.statusHistory || this.statusHistory.length === 0) {
      this.statusHistory = [
        {
          status: this.status || 'Saved',
          changedAt: this.appliedDate || new Date(),
          note: 'Initial application creation'
        }
      ];
    }
  } else if (this.isModified('status')) {
    const history = this.statusHistory || [];
    const lastEntry = history.length > 0 ? history[history.length - 1] : null;
    if (!lastEntry || lastEntry.status !== this.status) {
      history.push({
        status: this.status,
        changedAt: new Date(),
        note: `Status updated to ${this.status}`
      });
      this.statusHistory = history;
    }
  }
  next();
});

// Compound index for user and status for high-speed Kanban and analytics queries
jobApplicationSchema.index({ userId: 1, status: 1 });
jobApplicationSchema.index({ userId: 1, company: 1 });
jobApplicationSchema.index({ userId: 1, 'statusHistory.status': 1 });

module.exports = mongoose.model('JobApplication', jobApplicationSchema);
