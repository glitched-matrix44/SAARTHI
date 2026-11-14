const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema(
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
    dueDate: {
      type: Date,
      required: true,
      index: true
    },
    type: {
      type: String,
      enum: ['follow-up', 'interview', 'assessment', 'offer-deadline', 'custom'],
      default: 'follow-up'
    },
    isCompleted: {
      type: Boolean,
      default: false
    },
    bullJobId: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true
  }
);

reminderSchema.index({ userId: 1, dueDate: 1, isCompleted: 1 });

module.exports = mongoose.model('Reminder', reminderSchema);
