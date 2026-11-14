const mongoose = require('mongoose');

const interviewCompanySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    logo: {
      type: String,
      default: ''
    },
    domain: {
      type: String,
      default: ''
    },
    industry: {
      type: String,
      default: 'Information Technology & Services'
    },
    description: {
      type: String,
      default: ''
    },
    verified: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('InterviewCompany', interviewCompanySchema);
