const fs = require('fs');
const Resume = require('../models/Resume');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const UserActivity = require('../models/UserActivity');
const aiClient = require('../services/aiClient');
const storageService = require('../services/storageService');
const { successResponse, errorResponse } = require('../utils/responseHandler');

const uploadResume = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;

    if (!req.file) {
      return errorResponse(res, 400, 'Resume PDF file is required');
    }

    // Save file via storage adapter
    const saved = await storageService.saveFile(req.file, 'resumes');

    // Parse resume via AI microservice (or internal fallback parser)
    let parsedResult;
    try {
      parsedResult = await aiClient.parseResume({
        filePath: saved.filePath || req.file.path,
        filename: req.file.originalname
      });
    } catch (parseErr) {
      parsedResult = { data: null };
    }

    // Check if this is user's first resume, make primary if so
    const existingCount = await Resume.countDocuments({ userId });

    const resume = await Resume.create({
      userId,
      filename: req.file.originalname,
      filePath: saved.url,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      rawText: parsedResult?.data?.rawText || '',
      parsedData: parsedResult?.data || {
        contact: {},
        education: [],
        skills: { technical: [], soft: [] },
        experience: [],
        projects: []
      },
      isPrimary: existingCount === 0
    });

    // Run initial analysis
    const analysisResult = await aiClient.analyzeResume(resume.parsedData, resume.rawText);
    const analysis = await ResumeAnalysis.create({
      userId,
      resumeId: resume._id,
      overallScore: analysisResult?.data?.overallScore || 75,
      atsScore: analysisResult?.data?.atsScore || 70,
      sectionScores: analysisResult?.data?.sectionScores || {},
      missingSections: analysisResult?.data?.missingSections || [],
      weakBulletPoints: analysisResult?.data?.weakBulletPoints || [],
      detectedSkills: analysisResult?.data?.detectedSkills || [],
      recommendations: analysisResult?.data?.recommendations || []
    });

    await UserActivity.create({
      userId,
      action: 'RESUME_UPLOADED',
      description: `Uploaded new resume: ${resume.filename} (Score: ${analysis.overallScore}%)`,
      metadata: { resumeId: resume._id }
    });

    return successResponse(res, 201, 'Resume uploaded and analyzed successfully', {
      resume,
      analysis
    });
  } catch (error) {
    next(error);
  }
};

const getResumes = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const resumes = await Resume.find({ userId }).sort({ isPrimary: -1, createdAt: -1 });
    return successResponse(res, 200, 'Resumes retrieved', resumes);
  } catch (error) {
    next(error);
  }
};

const getResumeById = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const resume = await Resume.findOne({ _id: req.params.id, userId });
    if (!resume) return errorResponse(res, 404, 'Resume not found');

    const latestAnalysis = await ResumeAnalysis.findOne({ resumeId: resume._id }).sort({ createdAt: -1 });

    return successResponse(res, 200, 'Resume retrieved', {
      resume,
      analysis: latestAnalysis
    });
  } catch (error) {
    next(error);
  }
};

const setPrimaryResume = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    await Resume.updateMany({ userId }, { isPrimary: false });

    const resume = await Resume.findOneAndUpdate(
      { _id: req.params.id, userId },
      { isPrimary: true },
      { new: true }
    );

    if (!resume) return errorResponse(res, 404, 'Resume not found');
    return successResponse(res, 200, 'Primary resume set', resume);
  } catch (error) {
    next(error);
  }
};

const deleteResume = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const resume = await Resume.findOneAndDelete({ _id: req.params.id, userId });
    if (!resume) return errorResponse(res, 404, 'Resume not found');

    await ResumeAnalysis.deleteMany({ resumeId: req.params.id });
    return successResponse(res, 200, 'Resume deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadResume,
  getResumes,
  getResumeById,
  setPrimaryResume,
  deleteResume
};
