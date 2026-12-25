const Resume = require('../models/Resume');
const ResumeVersion = require('../models/ResumeVersion');
const CoverLetter = require('../models/CoverLetter');
const Document = require('../models/Document');
const UserActivity = require('../models/UserActivity');
const aiClient = require('../services/aiClient');
const { generateTailoredResumePdf } = require('../services/resumePdfGenerator');
const { successResponse, errorResponse } = require('../utils/responseHandler');

const optimizeResume = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { resumeId, jobId, jobTitle, jobDescription } = req.body;

    if (!resumeId) {
      return errorResponse(res, 400, 'Resume ID is required for tailoring');
    }

    const cleanTitle = typeof jobTitle === 'string' ? jobTitle.trim() : '';
    const cleanDesc = typeof jobDescription === 'string' ? jobDescription.trim() : '';

    if (!cleanTitle && !cleanDesc) {
      return errorResponse(res, 400, 'Target Job Title or Job Description is required for tailoring');
    }

    const resume = await Resume.findOne({ _id: resumeId, userId });
    if (!resume) return errorResponse(res, 404, 'Resume not found');

    const result = await aiClient.optimizeResume(
      resume.parsedData,
      cleanDesc,
      cleanTitle,
      resume.rawText || ''
    );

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

    // Also generate a real downloadable PDF file and save it in /documents
    const originalResume = originalResumeId
      ? await Resume.findOne({ _id: originalResumeId, userId }).lean()
      : null;

    let savedDocument = null;
    try {
      const pdfInfo = await generateTailoredResumePdf({
        candidateName: originalResume?.parsedData?.contact?.name || req.user.name || 'Candidate',
        contact: originalResume?.parsedData?.contact || {},
        targetRole: targetRole || 'Target Role',
        optimizedSummary: optimizedSummary || '',
        optimizedExperience: Array.isArray(optimizedExperience) ? optimizedExperience : [],
        skills: originalResume?.parsedData?.skills?.technical || [],
        education: originalResume?.parsedData?.education || [],
        highlightedKeywords: Array.isArray(highlightedKeywords) ? highlightedKeywords : []
      });

      savedDocument = await Document.create({
        userId,
        jobId: jobId || null,
        title: pdfInfo.title,
        category: 'Resume',
        filePath: pdfInfo.relativeUrl,
        fileSize: pdfInfo.size,
        mimeType: pdfInfo.mimeType
      });
    } catch (pdfErr) {
      console.error('Failed to generate tailored resume PDF:', pdfErr.message);
    }

    await UserActivity.create({
      userId,
      action: 'RESUME_VERSION_SAVED',
      description: `Saved tailored resume to Documents: ${savedDocument?.title || version.versionName}`,
      metadata: { versionId: version._id, documentId: savedDocument?._id || null }
    });

    return successResponse(res, 201, 'Tailored resume saved to Documents!', {
      version,
      document: savedDocument
    });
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
