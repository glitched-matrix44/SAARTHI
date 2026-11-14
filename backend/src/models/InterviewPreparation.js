const mongoose = require('mongoose');

const interviewPreparationSchema = new mongoose.Schema(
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
    jobTitle: {
      type: String,
      required: true
    },
    company: {
      type: String,
      default: ''
    },
    questions: [
      {
        category: {
          type: String,
          enum: ['Technical', 'Behavioral', 'HR', 'DSA', 'Situational'],
          default: 'Technical'
        },
        difficulty: {
          type: String,
          enum: ['Easy', 'Medium', 'Hard'],
          default: 'Medium'
        },
        question: { type: String, required: true },
        starFramework: {
          situation: String,
          task: String,
          action: String,
          result: String
        },
        modelAnswer: String,
        tips: String,
        savedByUser: { type: Boolean, default: false }
      }
    ]
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('InterviewPreparation', interviewPreparationSchema);
