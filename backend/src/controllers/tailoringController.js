const Resume = require('../models/Resume');
const ResumeVersion = require('../models/ResumeVersion');
const CoverLetter = require('../models/CoverLetter');
const UserActivity = require('../models/UserActivity');
const aiClient = require('../services/aiClient');
const { successResponse, errorResponse } = require('../utils/responseHandler');

const optimizeResume = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { resumeId, jobId, jobTitle, jobDescription } = req.body;

    if (!resumeId || !jobDescription) {
      return errorResponse(res, 400, 'Resume ID and Job Description are required for tailoring');
    }

    const resume = await Resume.findOne({ _id: resumeId, userId });
    if (!resume) return errorResponse(res, 404, 'Resume not found');

    const result = await aiClient.optimizeResume(resume.parsedData, jobDescription, jobTitle);

    return successResponse(res, 200, 'Resume optimization generated for review', {
      originalResume: resume,
      tailoredSuggestions: result.data
    });
  } catch (error) {
    next(error);
  }
};

const saveTailoredVersion = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { originalResumeId, jobId, versionName, targetRole, optimizedSummary, optimizedExperience, highlightedKeywords } = req.body;

    const version = await ResumeVersion.create({
      userId,
      originalResumeId,
      jobId: jobId || null,
      versionName: versionName || `Tailored - ${targetRole || 'Custom'}`,
      targetRole: targetRole || '',
      optimizedSummary: optimizedSummary || '',
      optimizedExperience: optimizedExperience || [],
      highlightedKeywords: highlightedKeywords || []
    });

    await UserActivity.create({
      userId,
      action: 'RESUME_VERSION_SAVED',
      description: `Saved tailored resume version: ${version.versionName}`,
      metadata: { versionId: version._id }
    });

    return successResponse(res, 201, 'Tailored resume version saved successfully', version);
  } catch (error) {
    next(error);
  }
};

const getTailoredVersions = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const versions = await ResumeVersion.find({ userId })
      .populate('originalResumeId', 'filename')
      .populate('jobId', 'company title')
      .sort({ createdAt: -1 });

    return successResponse(res, 200, 'Tailored versions retrieved', versions);
  } catch (error) {
    next(error);
  }
};

const generateCoverLetter = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { resumeId, jobId, company, jobTitle, tone } = req.body;

    if (!company || !jobTitle) {
      return errorResponse(res, 400, 'Company and Job Title are required');
    }

    let resumeData = null;
    if (resumeId) {
      const resume = await Resume.findOne({ _id: resumeId, userId });
      if (resume) resumeData = resume.parsedData;
    }

    const aiResult = await aiClient.generateCoverLetter(
      req.user.name,
      resumeData,
      company,
      jobTitle,
      tone || 'Professional'
    );

    const letter = await CoverLetter.create({
      userId,
      jobId: jobId || null,
      company,
      jobTitle,
      tone: tone || 'Professional',
      content: aiResult.data.content
    });

    await UserActivity.create({
      userId,
      action: 'COVER_LETTER_GENERATED',
      description: `Generated cover letter for ${jobTitle} at ${company}`,
      metadata: { letterId: letter._id }
    });

    return successResponse(res, 201, 'Cover letter generated successfully', letter);
  } catch (error) {
    next(error);
  }
};

const getCoverLetters = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const letters = await CoverLetter.find({ userId }).sort({ createdAt: -1 });
    return successResponse(res, 200, 'Cover letters retrieved', letters);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  optimizeResume,
  saveTailoredVersion,
  getTailoredVersions,
  generateCoverLetter,
  getCoverLetters
};
