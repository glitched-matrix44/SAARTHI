const mongoose = require('mongoose');
const JobMatch = require('../models/JobMatch');
const Resume = require('../models/Resume');
const JobApplication = require('../models/JobApplication');
const UserActivity = require('../models/UserActivity');
const aiClient = require('../services/aiClient');
const { successResponse, errorResponse } = require('../utils/responseHandler');

const analyzeJobMatch = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { resumeId, jobId, jobTitle, jobDescription } = req.body;

    if (!resumeId || !jobDescription || !jobDescription.trim()) {
      return errorResponse(res, 400, 'Resume ID and Job Description are required for matching');
    }

    if (!mongoose.Types.ObjectId.isValid(resumeId)) {
      return errorResponse(res, 400, 'Invalid Resume ID format');
    }

    const resume = await Resume.findOne({ _id: resumeId, userId });
    if (!resume) return errorResponse(res, 404, 'Resume not found');

    const resumeData = {
      ...(resume.parsedData?.toObject ? resume.parsedData.toObject() : (resume.parsedData || {})),
      rawText: resume.rawText || '',
      filename: resume.filename
    };

    // Call AI Matching Service
    const aiResult = await aiClient.matchJob(resumeData, jobDescription.trim(), jobTitle || 'Target Position');
    const matchData = aiResult.data;

    const jobMatch = await JobMatch.create({
      userId,
      resumeId: resume._id,
      jobId: (jobId && mongoose.Types.ObjectId.isValid(jobId)) ? jobId : null,
      jobTitle: jobTitle || 'Target Position',
      jobDescription: jobDescription.trim(),
      overallMatchScore: matchData.overallMatchScore,
      breakdown: matchData.breakdown,
      matchedSkills: matchData.matchedSkills,
      missingSkills: matchData.missingSkills,
      keywordGaps: matchData.keywordGaps,
      explanation: matchData.explanation,
      recommendations: matchData.recommendations
    });

    await UserActivity.create({
      userId,
      action: 'JOB_MATCH_ANALYZED',
      description: `Evaluated match for ${jobTitle || 'Role'} (Score: ${matchData.overallMatchScore}%)`,
      metadata: { matchId: jobMatch._id }
    });

    return successResponse(res, 201, 'Job match analysis completed', jobMatch);
  } catch (error) {
    next(error);
  }
};

const getMatchHistory = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const history = await JobMatch.find({ userId })
      .populate('resumeId', 'filename')
      .populate('jobId', 'company title')
      .sort({ createdAt: -1 });

    return successResponse(res, 200, 'Match history retrieved', history);
  } catch (error) {
    next(error);
  }
};

const getMatchById = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const match = await JobMatch.findOne({ _id: req.params.id, userId })
      .populate('resumeId')
      .populate('jobId');

    if (!match) return errorResponse(res, 404, 'Match record not found');
    return successResponse(res, 200, 'Match record retrieved', match);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  analyzeJobMatch,
  getMatchHistory,
  getMatchById
};
