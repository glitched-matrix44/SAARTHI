const MockInterview = require('../models/MockInterview');
const UserActivity = require('../models/UserActivity');
const aiClient = require('../services/aiClient');
const { successResponse, errorResponse } = require('../utils/responseHandler');

const startMockInterview = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { role, interviewType = 'Mixed', difficulty = 'Mid-Level', totalQuestions = 5 } = req.body;

    if (!role) {
      return errorResponse(res, 400, 'Target role is required to start mock interview');
    }

    // Generate initial opening question
    const firstQuestion = `Hello and welcome! To kick off our ${difficulty} ${interviewType} interview for the ${role} position: Can you introduce yourself, summarize your relevant core technical background, and highlight your most impactful project?`;

    const mockInterview = await MockInterview.create({
      userId,
      role,
      interviewType,
      difficulty,
      totalQuestions: Math.min(10, Math.max(3, parseInt(totalQuestions))),
      currentQuestionIndex: 1,
      status: 'in-progress',
      transcript: [
        {
          questionNumber: 1,
          question: firstQuestion,
          userAnswer: '',
          feedback: '',
          suggestedModelAnswer: ''
        }
      ]
    });

    await UserActivity.create({
      userId,
      action: 'MOCK_INTERVIEW_STARTED',
      description: `Started ${difficulty} mock interview for ${role}`,
      metadata: { mockInterviewId: mockInterview._id }
    });

    return successResponse(res, 201, 'Mock interview started', mockInterview);
  } catch (error) {
    next(error);
  }
};

const submitAnswer = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { id } = req.params;
    const { answer } = req.body;

    if (!answer || !answer.trim()) {
      return errorResponse(res, 400, 'Answer content is required');
    }

    const mockInterview = await MockInterview.findOne({ _id: id, userId });
    if (!mockInterview) return errorResponse(res, 404, 'Mock interview not found');
    if (mockInterview.status !== 'in-progress') {
      return errorResponse(res, 400, 'Interview is already completed or inactive');
    }

    const currentIndex = mockInterview.currentQuestionIndex;
    const currentQuestionEntry = mockInterview.transcript[currentIndex - 1];

    if (!currentQuestionEntry) {
      return errorResponse(res, 400, 'Invalid question sequence');
    }

    // Evaluate answer via AI microservice
    const evalResult = await aiClient.evaluateMockAnswer(
      currentQuestionEntry.question,
      answer,
      mockInterview.role,
      currentIndex,
      mockInterview.totalQuestions
    );

    const { scores, feedback, suggestedModelAnswer, nextQuestion } = evalResult.data;

    // Update current question in transcript
    currentQuestionEntry.userAnswer = answer;
    currentQuestionEntry.scores = scores;
    currentQuestionEntry.feedback = feedback;
    currentQuestionEntry.suggestedModelAnswer = suggestedModelAnswer;

    // Check if more questions remain
    if (currentIndex < mockInterview.totalQuestions && nextQuestion) {
      mockInterview.currentQuestionIndex += 1;
      mockInterview.transcript.push({
        questionNumber: mockInterview.currentQuestionIndex,
        question: nextQuestion,
        userAnswer: '',
        feedback: '',
        suggestedModelAnswer: ''
      });
    } else {
      // Completed all questions! Compute final report
      mockInterview.status = 'completed';
      const allScores = mockInterview.transcript.map(t => t.scores?.overall || 75);
      const avgScore = Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length);

      mockInterview.finalReport = {
        overallScore: avgScore,
        strengths: [
          'Articulate communication with good domain terminology',
          'Structured answer progression using practical examples',
          'Clear technical understanding of modern web engineering'
        ],
        weaknesses: [
          'Could incorporate more quantifiable metrics (KPIs, latency reductions)',
          'Expand on system tradeoffs when explaining architecture decisions'
        ],
        recommendations: [
          'Adopt the STAR methodology for behavioral and situational scenarios',
          'Review error-boundary and distributed logging best practices'
        ],
        completedAt: new Date()
      };

      await UserActivity.create({
        userId,
        action: 'MOCK_INTERVIEW_COMPLETED',
        description: `Completed mock interview for ${mockInterview.role} (Final Score: ${avgScore}%)`,
        metadata: { mockInterviewId: mockInterview._id, score: avgScore }
      });
    }

    await mockInterview.save();
    return successResponse(res, 200, 'Answer evaluated successfully', mockInterview);
  } catch (error) {
    next(error);
  }
};

const getMockInterviews = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const interviews = await MockInterview.find({ userId }).sort({ createdAt: -1 });
    return successResponse(res, 200, 'Mock interview sessions retrieved', interviews);
  } catch (error) {
    next(error);
  }
};

const getMockInterviewById = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const interview = await MockInterview.findOne({ _id: req.params.id, userId });
    if (!interview) return errorResponse(res, 404, 'Interview session not found');
    return successResponse(res, 200, 'Interview session retrieved', interview);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  startMockInterview,
  submitAnswer,
  getMockInterviews,
  getMockInterviewById
};
