const mongoose = require('mongoose');

const interviewQuestionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    mockInterviewId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MockInterview'
    },
    question: {
      type: String,
      required: true
    },
    category: {
      type: String,
      enum: ['Technical', 'Behavioral', 'HR', 'System Design'],
      default: 'Technical'
    },
    userAnswer: String,
    score: Number,
    feedback: String
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('InterviewQuestion', interviewQuestionSchema);
