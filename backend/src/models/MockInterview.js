const mongoose = require('mongoose');

const mockInterviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    company: {
      type: String,
      default: ''
    },
    prepSessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InterviewPreparation',
      default: null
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
      enum: ['Junior', 'Mid-Level', 'Senior', 'Staff', 'Easy', 'Medium', 'Hard'],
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
      default: 4
    },
    transcript: [
      {
        questionNumber: Number,
        question: String,
        category: { type: String, default: 'Technical' },
        topic: { type: String, default: '' },
        expectedAnswerPoints: [{ type: String }],
        userAnswer: String,
        isAttempted: { type: Boolean, default: false },
        isMeaningful: { type: Boolean, default: false },
        isRelevant: { type: Boolean, default: false },
        scores: {
          relevance: { type: Number, default: 0 },
          technicalAccuracy: { type: Number, default: 0 },
          completeness: { type: Number, default: 0 },
          clarity: { type: Number, default: 0 },
          communicationStructure: { type: Number, default: 0 },
          overall: { type: Number, default: 0 }
        },
        feedback: String,
        strengths: [{ type: String }],
        missingConcepts: [{ type: String }],
        suggestedModelAnswer: String,
        sourceName: String,
        submittedAt: { type: Date, default: Date.now }
      }
    ],
    finalReport: {
      overallScore: { type: Number, default: 0 },
      totalAttempted: { type: Number, default: 0 },
      unansweredCount: { type: Number, default: 0 },
      meaninglessCount: { type: Number, default: 0 },
      questionScores: [
        {
          questionNumber: Number,
          category: String,
          score: Number
        }
      ],
      correctConcepts: [String],
      missingConcepts: [String],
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
