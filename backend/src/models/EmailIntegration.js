const mongoose = require('mongoose');

const emailIntegrationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    googleConnected: {
      type: Boolean,
      default: false
    },
    accessToken: {
      type: String,
      default: null,
      select: false
    },
    refreshToken: {
      type: String,
      default: null,
      select: false
    },
    tokenExpiry: Date,
    lastSyncedAt: Date,
    detectedEmails: [
      {
        emailId: String,
        from: String,
        subject: String,
        date: Date,
        detectedCompany: String,
        suggestedStatus: {
          type: String,
          enum: ['Applied', 'Assessment', 'Interviewing', 'Offered', 'Rejected']
        },
        matchedJobId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'JobApplication'
        },
        userActionTaken: {
          type: String,
          enum: ['pending', 'accepted', 'dismissed'],
          default: 'pending'
        }
      }
    ]
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('EmailIntegration', emailIntegrationSchema);
