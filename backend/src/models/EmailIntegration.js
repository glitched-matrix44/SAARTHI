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
    googleEmail: {
      type: String,
      default: null
    },
    // Tokens stored with select:false so they never appear in default queries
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
        emailId: { type: String, required: true },
        from: String,
        subject: String,
        snippet: String,
        date: Date,
        detectedCompany: String,
        emailLabel: String,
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
