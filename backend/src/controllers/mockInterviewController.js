const MockInterview = require('../models/MockInterview');
const InterviewPreparation = require('../models/InterviewPreparation');
const UserActivity = require('../models/UserActivity');
const interviewResourceEngine = require('../services/interviewResourceEngine');
const { successResponse, errorResponse } = require('../utils/responseHandler');

const startMockInterview = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const {
      company = '',
      role,
      interviewType = 'Mixed',
      difficulty = 'Medium',
      totalQuestions = 4,
      prepSessionId = null
    } = req.body;

    if (!role) {
      return errorResponse(res, 400, 'Target role is required to start mock interview');
    }

    // Retrieve curated syllabus questions from the Shared Interview Resource Engine
    const groundedResult = await interviewResourceEngine.generateGroundedQuestions({
      company,
      roleTitle: role,
      difficulty,
      count: Math.min(6, Math.max(3, parseInt(totalQuestions) || 4))
    });

    // Populate the transcript with the curated question syllabus
    const transcript = groundedResult.questions.map((q, idx) => ({
      questionNumber: idx + 1,
      question: q.question,
      category: q.category,
      topic: q.topic,
      expectedAnswerPoints: q.expectedAnswerPoints || [],
      userAnswer: '',
      isAttempted: false,
      isMeaningful: false,
      isRelevant: false,
      scores: {
        relevance: 0,
        technicalAccuracy: 0,
        completeness: 0,
        clarity: 0,
        communicationStructure: 0,
        overall: 0
      },
      feedback: '',
      strengths: [],
      missingConcepts: [],
      suggestedModelAnswer: q.modelAnswer || '',
      sourceName: q.sourceName || ''
    }));

    const mockInterview = await MockInterview.create({
      userId,
      company: groundedResult.company,
      role: groundedResult.role,
      prepSessionId: prepSessionId || null,
      interviewType,
      difficulty,
      totalQuestions: transcript.length,
      currentQuestionIndex: 1,
      status: 'in-progress',
      transcript
    });

    await UserActivity.create({
      userId,
      action: 'MOCK_INTERVIEW_STARTED',
      description: `Started ${difficulty} mock interview for ${groundedResult.role} at ${groundedResult.company || 'Enterprise'}`,
      metadata: { mockInterviewId: mockInterview._id }
    });

    return successResponse(res, 201, 'Mock interview started', mockInterview);
  } catch (error) {
    next(error);
  }
};

const startFromPrep = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { prepId } = req.body;

    if (!prepId) {
      return errorResponse(res, 400, 'Interview prep ID is required');
    }

    const prep = await InterviewPreparation.findOne({ _id: prepId, userId });
    if (!prep) {
      return errorResponse(res, 404, 'Preparation session not found');
    }

    const prepQuestions = Array.isArray(prep.questions) ? prep.questions : [];
    if (prepQuestions.length === 0) {
      req.body.company = prep.company;
      req.body.role = prep.jobTitle;
      req.body.prepSessionId = prep._id;
      req.body.difficulty = prep.difficulty || 'Medium';
      return startMockInterview(req, res, next);
    }

    // Load the EXACT questions from the saved prep bank into the mock interview
    const transcript = prepQuestions.map((q, idx) => ({
      questionNumber: idx + 1,
      question: q.question,
      category: q.category || 'Technical',
      topic: q.topic || '',
      expectedAnswerPoints: q.expectedAnswerPoints || [],
      userAnswer: '',
      isAttempted: false,
      isMeaningful: false,
      isRelevant: false,
      scores: {
        relevance: 0,
        technicalAccuracy: 0,
        completeness: 0,
        clarity: 0,
        communicationStructure: 0,
        overall: 0
      },
      feedback: '',
      strengths: [],
      missingConcepts: [],
      suggestedModelAnswer: q.modelAnswer || '',
      sourceName: q.sourceName || ''
    }));

    const mockInterview = await MockInterview.create({
      userId,
      company: prep.company || '',
      role: prep.jobTitle,
      prepSessionId: prep._id,
      interviewType: 'Mixed',
      difficulty: prep.difficulty || 'Medium',
      totalQuestions: transcript.length,
      currentQuestionIndex: 1,
      status: 'in-progress',
      transcript
    });

    await UserActivity.create({
      userId,
      action: 'MOCK_INTERVIEW_STARTED',
      description: `Started mock interview from saved prep bank: ${prep.jobTitle}${prep.company ? ` @ ${prep.company}` : ''}`,
      metadata: { mockInterviewId: mockInterview._id, prepId: prep._id }
    });

    return successResponse(res, 201, 'Mock interview started from saved prep bank', mockInterview);
  } catch (error) {
    next(error);
  }
};

const submitAnswer = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const { id } = req.params;
    const { answer } = req.body;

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

    // Multi-stage answer evaluation via Shared Resource Engine
    const evalResult = interviewResourceEngine.evaluateCandidateResponse({
      questionText: currentQuestionEntry.question,
      userAnswer: answer,
      roleTitle: mockInterview.role,
      category: currentQuestionEntry.category || 'Technical',
      difficulty: mockInterview.difficulty || 'Medium',
      expectedAnswerPoints: currentQuestionEntry.expectedAnswerPoints || []
    });

    // Update current question in transcript with strict, reliable scoring
    currentQuestionEntry.userAnswer = answer || '';
    currentQuestionEntry.isAttempted = evalResult.isAttempted;
    currentQuestionEntry.isMeaningful = evalResult.isMeaningful;
    currentQuestionEntry.isRelevant = evalResult.isRelevant;
    currentQuestionEntry.scores = evalResult.scores;
    currentQuestionEntry.feedback = evalResult.feedback;
    currentQuestionEntry.strengths = evalResult.strengths || [];
    currentQuestionEntry.missingConcepts = evalResult.missingConcepts || [];
    if (evalResult.suggestedModelAnswer && !currentQuestionEntry.suggestedModelAnswer) {
      currentQuestionEntry.suggestedModelAnswer = evalResult.suggestedModelAnswer;
    }
    currentQuestionEntry.submittedAt = new Date();

    // Check if more questions remain
    if (currentIndex < mockInterview.totalQuestions) {
      mockInterview.currentQuestionIndex += 1;
    } else {
      // Completed all questions! Compute comprehensive final report
      mockInterview.status = 'completed';

      const evaluatedItems = mockInterview.transcript;
      const questionScores = evaluatedItems.map((t) => ({
        questionNumber: t.questionNumber,
        category: t.category,
        score: t.scores?.overall || 0
      }));

      const totalAttempted = evaluatedItems.filter((t) => t.isAttempted && t.isMeaningful).length;
      const unansweredCount = evaluatedItems.filter((t) => !t.isAttempted).length;
      const meaninglessCount = evaluatedItems.filter((t) => t.isAttempted && !t.isMeaningful).length;

      // Transparent average score: sum of all question scores divided by total questions
      const scoreSum = questionScores.reduce((acc, q) => acc + q.score, 0);
      const overallAvgScore = Math.round(scoreSum / evaluatedItems.length);

      // Aggregate strengths & missing concepts
      const allStrengths = [];
      const allMissing = [];

      evaluatedItems.forEach((t) => {
        if (t.strengths) allStrengths.push(...t.strengths);
        if (t.missingConcepts) allMissing.push(...t.missingConcepts);
      });

      const uniqueStrengths = [...new Set(allStrengths)].slice(0, 4);
      const uniqueMissing = [...new Set(allMissing)].slice(0, 4);

      const recommendations = [];
      if (meaninglessCount > 0) {
        recommendations.push('Avoid submitting placeholder characters or non-responsive answers; explain your technical thought process.');
      }
      if (uniqueMissing.length > 0) {
        recommendations.push(`Deepen preparation on: ${uniqueMissing.slice(0, 2).join(' and ')}.`);
      }
      recommendations.push('Structure complex answers using the STAR method (Situation, Task, Action, Result) with measurable metrics.');
      recommendations.push('State time and space complexity explicitly for algorithmic and data structure problems.');

      mockInterview.finalReport = {
        overallScore: overallAvgScore,
        totalAttempted,
        unansweredCount,
        meaninglessCount,
        questionScores,
        correctConcepts: uniqueStrengths,
        missingConcepts: uniqueMissing,
        strengths: uniqueStrengths.length > 0 ? uniqueStrengths : ['Showed commitment to completing the interview practice session'],
        weaknesses: uniqueMissing.length > 0 ? uniqueMissing : ['Elaborate with deeper architectural examples'],
        recommendations,
        completedAt: new Date()
      };

      await UserActivity.create({
        userId,
        action: 'MOCK_INTERVIEW_COMPLETED',
        description: `Completed mock interview for ${mockInterview.role} (Final Score: ${overallAvgScore}%)`,
        metadata: { mockInterviewId: mockInterview._id, score: overallAvgScore }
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
  startFromPrep,
  submitAnswer,
  getMockInterviews,
  getMockInterviewById
};
