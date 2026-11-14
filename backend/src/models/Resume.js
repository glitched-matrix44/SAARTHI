const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    filename: {
      type: String,
      required: true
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
    },
    rawText: {
      type: String,
      default: ''
    },
    parsedData: {
      contact: {
        name: { type: String, default: '' },
        email: { type: String, default: '' },
        phone: { type: String, default: '' },
        location: { type: String, default: '' },
        linkedin: { type: String, default: '' },
        github: { type: String, default: '' }
      },
      education: [
        {
          institution: String,
          degree: String,
          year: String,
          gpa: String
        }
      ],
      skills: {
        technical: [String],
        soft: [String]
      },
      experience: [
        {
          company: String,
          role: String,
          duration: String,
          description: [String]
        }
      ],
      projects: [
        {
          name: String,
          description: String,
          technologies: [String],
          link: String
        }
      ]
    },
    isPrimary: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

resumeSchema.index({ userId: 1, isPrimary: 1 });

module.exports = mongoose.model('Resume', resumeSchema);
