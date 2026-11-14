const InterviewPreparation = require('../models/InterviewPreparation');
const UserActivity = require('../models/UserActivity');
const aiClient = require('../services/aiClient');
const { successResponse, errorResponse } = require('../utils/responseHandler');

const generateQuestions = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { jobTitle, company, difficulty = 'Medium', jobId } = req.body;

    if (!jobTitle) {
      return errorResponse(res, 400, 'Job title is required');
    }

    const aiResult = await aiClient.generateInterviewPrep(jobTitle, company, difficulty);
    const questions = aiResult.data.questions;

    const prep = await InterviewPreparation.create({
      userId,
      jobId: jobId || null,
      jobTitle,
      company: company || '',
      questions
    });

    await UserActivity.create({
      userId,
      action: 'INTERVIEW_PREP_GENERATED',
      description: `Generated interview preparation questions for ${jobTitle}`,
      metadata: { prepId: prep._id }
    });

    return successResponse(res, 201, 'Interview questions generated', prep);
  } catch (error) {
    next(error);
  }
};

const getSavedPreps = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const preps = await InterviewPreparation.find({ userId })
      .populate('jobId', 'company title')
      .sort({ createdAt: -1 });

    return successResponse(res, 200, 'Saved interview prep sessions retrieved', preps);
  } catch (error) {
    next(error);
  }
};

const toggleSaveQuestion = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { prepId, questionIndex } = req.body;

    const prep = await InterviewPreparation.findOne({ _id: prepId, userId });
    if (!prep || !prep.questions[questionIndex]) {
      return errorResponse(res, 404, 'Preparation card not found');
    }

    prep.questions[questionIndex].savedByUser = !prep.questions[questionIndex].savedByUser;
    await prep.save();

    return successResponse(res, 200, 'Question bookmark toggled', prep);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  generateQuestions,
  getSavedPreps,
  toggleSaveQuestion
};
