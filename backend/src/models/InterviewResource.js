const mongoose = require('mongoose');

const interviewResourceSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InterviewCompany',
      index: true
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    roleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InterviewRole',
      index: true
    },
    roleTitle: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    category: {
      type: String,
      enum: ['Technical', 'Behavioral', 'DSA', 'HR'],
      required: true,
      index: true
    },
    topic: {
      type: String,
      required: true,
      trim: true
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium',
      index: true
    },
    competencies: [{ type: String, trim: true }],
    questions: [
      {
        question: { type: String, required: true },
        expectedAnswerPoints: [{ type: String }],
        followUpQuestions: [{ type: String }],
        modelAnswer: { type: String },
        starFramework: {
          situation: String,
          task: String,
          action: String,
          result: String
        },
        evaluationRubric: {
          keyCriteria: [String],
          deductions: [String]
        }
      }
    ],
    sourceName: {
      type: String,
      required: true,
      trim: true
    },
    sourceUrl: {
      type: String,
      default: ''
    },
    resourceType: {
      type: String,
      enum: ['Curated Guide', 'Verified Question Bank', 'Technical Syllabus', 'PDF Document'],
      default: 'Verified Question Bank'
    },
    verificationStatus: {
      type: String,
      enum: ['Verified', 'Community Submitted', 'Pending Verification'],
      default: 'Verified'
    },
    lastVerifiedDate: {
      type: Date,
      default: Date.now
    },
    tags: [{ type: String, trim: true }]
  },
  {
    timestamps: true
  }
);

interviewResourceSchema.index({ companyName: 1, roleTitle: 1, category: 1, difficulty: 1 });

module.exports = mongoose.model('InterviewResource', interviewResourceSchema);
