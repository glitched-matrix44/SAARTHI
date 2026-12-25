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
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium'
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
        topic: { type: String, default: '' },
        question: { type: String, required: true },
        expectedAnswerPoints: [{ type: String }],
        followUpQuestions: [{ type: String }],
        starFramework: {
          situation: String,
          task: String,
          action: String,
          result: String
        },
        modelAnswer: String,
        tips: String,
        sourceName: { type: String, default: '' },
        sourceUrl: { type: String, default: '' },
        resourceType: { type: String, default: 'Curated Guide' },
        groundedInCuratedResource: { type: Boolean, default: false },
        disclosedLimitation: { type: String, default: null },
        savedByUser: { type: Boolean, default: false }
      }
    ]
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('InterviewPreparation', interviewPreparationSchema);
