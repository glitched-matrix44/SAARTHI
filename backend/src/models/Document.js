const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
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
    title: {
      type: String,
      required: true
    },
    category: {
      type: String,
      enum: ['Resume', 'Cover Letter', 'Offer Letter', 'Job Description', 'Certificate', 'Transcript', 'Other'],
      default: 'Other'
    },
    filePath: {
      type: String,
      required: true
    },
    fileSize: {
      type: Number,
      default: 0
    },
    mimeType: {
      type: String,
      default: 'application/pdf'
    }
  },
  {
    timestamps: true
  }
);

documentSchema.index({ userId: 1, category: 1 });

module.exports = mongoose.model('Document', documentSchema);
