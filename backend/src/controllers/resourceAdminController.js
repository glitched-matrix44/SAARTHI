const InterviewCompany = require('../models/InterviewCompany');
const InterviewRole = require('../models/InterviewRole');
const InterviewResource = require('../models/InterviewResource');
const interviewResourceEngine = require('../services/interviewResourceEngine');
const storageService = require('../services/storageService');
const { successResponse, errorResponse } = require('../utils/responseHandler');

const getResources = async (req, res, next) => {
  try {
    const { company, role, category, difficulty, search } = req.query;
    const query = {};

    if (company) query.companyName = new RegExp(company, 'i');
    if (role) query.roleTitle = new RegExp(role, 'i');
    if (category) query.category = category;
    if (difficulty) query.difficulty = difficulty;
    if (search) {
      query.$or = [
        { topic: new RegExp(search, 'i') },
        { 'questions.question': new RegExp(search, 'i') },
        { competencies: new RegExp(search, 'i') }
      ];
    }

    const resources = await InterviewResource.find(query).sort({ createdAt: -1 });
    return successResponse(res, 200, 'Interview resources retrieved', resources);
  } catch (error) {
    next(error);
  }
};

const createResource = async (req, res, next) => {
  try {
    const {
      companyName,
      roleTitle,
      category,
      topic,
      difficulty = 'Medium',
      competencies = [],
      questions = [],
      sourceName,
      sourceUrl = '',
      resourceType = 'Verified Question Bank',
      tags = []
    } = req.body;

    if (!companyName || !roleTitle || !category || !topic || !sourceName) {
      return errorResponse(res, 400, 'Company, Role, Category, Topic, and Source Name are required');
    }

    let companyDoc = await InterviewCompany.findOne({ name: new RegExp(`^${companyName}$`, 'i') });
    if (!companyDoc) {
      companyDoc = await InterviewCompany.create({
        name: companyName,
        slug: companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        verified: true
      });
    }

    let roleDoc = await InterviewRole.findOne({
      companyName: companyDoc.name,
      title: new RegExp(`^${roleTitle}$`, 'i')
    });
    if (!roleDoc) {
      roleDoc = await InterviewRole.create({
        companyId: companyDoc._id,
        companyName: companyDoc.name,
        title: roleTitle,
        slug: `${companyDoc.slug}-${roleTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        competencies: {
          technical: competencies,
          behavioral: [],
          dsa: [],
          hr: []
        }
      });
    }

    const resource = await InterviewResource.create({
      companyId: companyDoc._id,
      companyName: companyDoc.name,
      roleId: roleDoc._id,
      roleTitle: roleDoc.title,
      category,
      topic,
      difficulty,
      competencies,
      questions,
      sourceName,
      sourceUrl,
      resourceType,
      verificationStatus: 'Verified',
      lastVerifiedDate: new Date(),
      tags
    });

    return successResponse(res, 201, 'Interview resource created successfully', resource);
  } catch (error) {
    next(error);
  }
};

const importQuestionBank = async (req, res, next) => {
  try {
    const { companyName, roleTitle, category, topic, difficulty, questions, sourceName, sourceUrl } = req.body;

    if (!companyName || !roleTitle || !category || !Array.isArray(questions) || questions.length === 0) {
      return errorResponse(res, 400, 'Company, Role, Category, and an array of Questions are required');
    }

    let companyDoc = await InterviewCompany.findOne({ name: new RegExp(`^${companyName}$`, 'i') });
    if (!companyDoc) {
      companyDoc = await InterviewCompany.create({
        name: companyName,
        slug: companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      });
    }

    let roleDoc = await InterviewRole.findOne({
      companyName: companyDoc.name,
      title: new RegExp(`^${roleTitle}$`, 'i')
    });
    if (!roleDoc) {
      roleDoc = await InterviewRole.create({
        companyId: companyDoc._id,
        companyName: companyDoc.name,
        title: roleTitle,
        slug: `${companyDoc.slug}-${roleTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
      });
    }

    const formattedQuestions = questions.map((q) => ({
      question: typeof q === 'string' ? q : q.question,
      expectedAnswerPoints: q.expectedAnswerPoints || [],
      followUpQuestions: q.followUpQuestions || [],
      modelAnswer: q.modelAnswer || '',
      starFramework: q.starFramework || null
    }));

    const resource = await InterviewResource.create({
      companyId: companyDoc._id,
      companyName: companyDoc.name,
      roleId: roleDoc._id,
      roleTitle: roleDoc.title,
      category,
      topic: topic || `${roleTitle} ${category} Question Bank`,
      difficulty: difficulty || 'Medium',
      questions: formattedQuestions,
      sourceName: sourceName || 'Structured Question Bank Import',
      sourceUrl: sourceUrl || '',
      resourceType: 'Verified Question Bank',
      verificationStatus: 'Verified',
      lastVerifiedDate: new Date()
    });

    return successResponse(res, 201, `Imported ${formattedQuestions.length} questions into resource`, resource);
  } catch (error) {
    next(error);
  }
};

const uploadPdfResource = async (req, res, next) => {
  try {
    if (!req.file) {
      return errorResponse(res, 400, 'PDF document file is required');
    }

    const { companyName, roleTitle, category, topic, difficulty = 'Medium', sourceName } = req.body;

    const saved = await storageService.saveFile(req.file, 'resources');

    const resource = await InterviewResource.create({
      companyName: companyName || 'General Enterprise',
      roleTitle: roleTitle || 'Software Engineer',
      category: category || 'Technical',
      topic: topic || req.file.originalname,
      difficulty,
      sourceName: sourceName || req.file.originalname,
      sourceUrl: saved.url,
      resourceType: 'PDF Document',
      verificationStatus: 'Verified',
      lastVerifiedDate: new Date(),
      questions: [
        {
          question: `Core review question from ${req.file.originalname}: Explain the primary technical concepts outlined in this reference document.`,
          expectedAnswerPoints: ['Summarize primary technical architecture', 'Explain implementation trade-offs'],
          modelAnswer: `This reference document provides verified syllabus guidelines for ${roleTitle} at ${companyName}.`
        }
      ]
    });

    return successResponse(res, 201, 'PDF resource uploaded and cataloged', resource);
  } catch (error) {
    next(error);
  }
};

const updateResource = async (req, res, next) => {
  try {
    const resource = await InterviewResource.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!resource) return errorResponse(res, 404, 'Resource not found');
    return successResponse(res, 200, 'Resource updated successfully', resource);
  } catch (error) {
    next(error);
  }
};

const deleteResource = async (req, res, next) => {
  try {
    const resource = await InterviewResource.findByIdAndDelete(req.params.id);
    if (!resource) return errorResponse(res, 404, 'Resource not found');
    return successResponse(res, 200, 'Resource deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getResources,
  createResource,
  importQuestionBank,
  uploadPdfResource,
  updateResource,
  deleteResource
};
