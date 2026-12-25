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
      return errorResponse(res, 400, 'Resume file (PDF, DOCX, or TXT) is required');
    }

    // Parse resume FIRST from the local temp file before saving/uploading to Cloudinary
    // so text extraction always has direct access to the file bytes.
    let parsedResult;
    try {
      parsedResult = await aiClient.parseResume({
        filePath: req.file.path,
        filename: req.file.originalname,
        mimeType: req.file.mimetype
      });
    } catch (parseErr) {
      storageService.deleteFile(req.file.path);
      return errorResponse(
        res,
        422,
        parseErr.message || 'Failed to extract readable text from the uploaded resume.'
      );
    }

    const parsedData = parsedResult?.data;
    const rawText = parsedData?.rawText || '';

    if (!rawText || rawText.trim().length < 20) {
      storageService.deleteFile(req.file.path);
      return errorResponse(
        res,
        422,
        'Could not extract enough readable text from the uploaded resume. Please upload a text-based PDF, DOCX, or TXT file.'
      );
    }

    // Save file via storage adapter
    const saved = await storageService.saveFile(req.file, 'resumes');

    // Check if this is user's first resume, make primary if so
    const existingCount = await Resume.countDocuments({ userId });

    const resume = await Resume.create({
      userId,
      filename: req.file.originalname,
      filePath: saved.url,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      rawText,
      parsedData: {
        contact: parsedData.contact || {},
        education: Array.isArray(parsedData.education) ? parsedData.education : [],
        skills: {
          technical: Array.isArray(parsedData.skills?.technical) ? parsedData.skills.technical : [],
          soft: Array.isArray(parsedData.skills?.soft) ? parsedData.skills.soft : []
        },
        experience: Array.isArray(parsedData.experience) ? parsedData.experience : [],
        projects: Array.isArray(parsedData.projects) ? parsedData.projects : []
      },
      isPrimary: existingCount === 0
    });

    // Run real dynamic analysis on the extracted content
    const analysisResult = await aiClient.analyzeResume(parsedData, rawText);
    const analysisData = analysisResult?.data || {};

    const analysis = await ResumeAnalysis.create({
      userId,
      resumeId: resume._id,
      overallScore: typeof analysisData.overallScore === 'number' ? analysisData.overallScore : 0,
      atsScore: typeof analysisData.atsScore === 'number' ? analysisData.atsScore : 0,
      sectionScores: analysisData.sectionScores || {
        contact: 0,
        education: 0,
        skills: 0,
        experience: 0,
        formatting: 0
      },
      missingSections: Array.isArray(analysisData.missingSections) ? analysisData.missingSections : [],
      weakBulletPoints: Array.isArray(analysisData.weakBulletPoints) ? analysisData.weakBulletPoints : [],
      certificationsAudit: Array.isArray(analysisData.certificationsAudit) ? analysisData.certificationsAudit : [],
      detectedSkills: Array.isArray(analysisData.detectedSkills) ? analysisData.detectedSkills : [],
      recommendations: Array.isArray(analysisData.recommendations) ? analysisData.recommendations : []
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
