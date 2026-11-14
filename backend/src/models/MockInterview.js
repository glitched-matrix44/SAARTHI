const mongoose = require('mongoose');

const mockInterviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    role: {
      type: String,
      required: true
    },
    interviewType: {
      type: String,
      enum: ['Technical', 'Behavioral', 'Mixed', 'System Design', 'HR'],
      default: 'Mixed'
    },
    difficulty: {
      type: String,
      enum: ['Junior', 'Mid-Level', 'Senior', 'Staff'],
      default: 'Mid-Level'
    },
    status: {
      type: String,
      enum: ['in-progress', 'completed', 'abandoned'],
      default: 'in-progress'
    },
    currentQuestionIndex: {
      type: Number,
      default: 0
    },
    totalQuestions: {
      type: Number,
      default: 5
    },
    transcript: [
      {
        questionNumber: Number,
        question: String,
        userAnswer: String,
        scores: {
          relevance: Number,
          technicalAccuracy: Number,
          completeness: Number,
          clarity: Number,
          communicationStructure: Number,
          overall: Number
        },
        feedback: String,
        suggestedModelAnswer: String,
        submittedAt: { type: Date, default: Date.now }
      }
    ],
    finalReport: {
      overallScore: { type: Number, default: 0 },
      strengths: [String],
      weaknesses: [String],
      recommendations: [String],
      completedAt: Date
    }
  },
  {
    timestamps: true
  }
);

mockInterviewSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('MockInterview', mockInterviewSchema);
