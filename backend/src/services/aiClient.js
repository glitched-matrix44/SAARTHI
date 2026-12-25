const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');
const logger = require('../utils/logger');
const { extractTextFromFile, parseResumeText, analyzeResumeContent } = require('./resumeParser');
const { tailorResumeLocally, sanitizeJobTitle } = require('./resumeTailor');
const { calculateStrictJobMatch } = require('./jobMatcher');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';
const INTERNAL_AI_API_KEY = process.env.INTERNAL_AI_API_KEY || 'applyiq_internal_secret_api_key_ai_service_2025';

const aiApiClient = axios.create({
  baseURL: AI_SERVICE_URL,
  timeout: 45000, // 45 seconds for heavy embedding/ML tasks
  headers: {
    'Content-Type': 'application/json',
    'x-internal-api-key': INTERNAL_AI_API_KEY
  }
});

const aiService = {
  // Parse PDF/DOCX/TXT resume via AI microservice (with real local parser fallback)
  parseResume: async ({ filePath, filename, mimeType }) => {
    try {
      const formData = new FormData();
      formData.append('file', fs.createReadStream(filePath), {
        filename: filename || 'resume.pdf',
        contentType: mimeType || 'application/pdf'
      });

      const response = await aiApiClient.post('/api/resume/parse', formData, {
        headers: {
          ...formData.getHeaders(),
          'x-internal-api-key': INTERNAL_AI_API_KEY
        }
      });

      if (response.data?.data?.rawText) {
        return response.data;
      }
      throw new Error('AI microservice returned empty parsed text');
    } catch (err) {
      logger.warn(`AI Microservice parseResume unavailable (${err.message}). Using local text extraction & parser.`);
      const rawText = await extractTextFromFile(filePath, mimeType, filename);
      const parsed = parseResumeText(rawText);
      return {
        success: true,
        source: 'local-parser',
        data: parsed
      };
    }
  },

  // Audit and evaluate ATS resume score dynamically from actual parsed content
  analyzeResume: async (parsedData, rawText = '') => {
    try {
      const response = await aiApiClient.post('/api/resume/analyze', { parsedData, rawText });
      if (response.data?.data && typeof response.data.data.overallScore === 'number') {
        return response.data;
      }
      throw new Error('AI microservice returned incomplete analysis');
    } catch (err) {
      logger.warn(`AI Microservice analyzeResume unavailable (${err.message}). Using local deterministic ATS evaluation engine.`);
      const analysis = analyzeResumeContent(parsedData, rawText);
      return {
        success: true,
        source: 'local-analyzer',
        data: analysis
      };
    }
  },

  // Match resume against target job description using strict 0-100 scoring
  matchJob: async (resumeData, jobDescription, jobTitle = '') => {
    try {
      const response = await aiApiClient.post('/api/matching/analyze', { resumeData, jobDescription, jobTitle });
      const data = response.data?.data;
      if (data && typeof data.overallMatchScore === 'number' && Array.isArray(data.missingSkills)) {
        return response.data;
      }
      throw new Error('AI microservice returned incomplete match payload');
    } catch (err) {
      logger.warn(`AI Microservice matchJob unavailable (${err.message}). Using strict local matching engine.`);
      return {
        success: true,
        source: 'local-strict-matcher',
        data: calculateStrictJobMatch(resumeData, jobDescription, jobTitle)
      };
    }
  },

  // Tailor resume bullets and summary dynamically from the active resume & target job
  optimizeResume: async (resumeData, jobDescription, jobTitle, rawText = '') => {
    const cleanTitle = sanitizeJobTitle(jobTitle);
    const enrichedResumeData = {
      ...(resumeData || {}),
      rawText: rawText || resumeData?.rawText || ''
    };
    try {
      const response = await aiApiClient.post('/api/tailoring/optimize', {
        resumeData: enrichedResumeData,
        jobDescription: jobDescription || '',
        jobTitle: cleanTitle
      });
      if (response.data?.data?.optimizedSummary && !/Versatile Software Engineer with demonstrated expertise/i.test(response.data.data.optimizedSummary)) {
        return response.data;
      }
      throw new Error('AI microservice returned generic template output');
    } catch (err) {
      logger.warn(`AI Microservice optimizeResume unavailable (${err.message}). Using local dynamic tailoring engine.`);
      return {
        success: true,
        source: 'local-tailor',
        data: tailorResumeLocally(resumeData, rawText, jobDescription, cleanTitle)
      };
    }
  },

  // Generate customized cover letter
  generateCoverLetter: async (candidateName, resumeData, company, jobTitle, tone = 'Professional') => {
    try {
      const response = await aiApiClient.post('/api/tailoring/cover-letter', {
        candidateName,
        resumeData,
        company,
        jobTitle,
        tone
      });
      return response.data;
    } catch (err) {
      logger.warn(`AI Microservice generateCoverLetter failed: ${err.message}. Using fallback generator.`);
      return {
        success: true,
        data: {
          content: `Dear Hiring Team at ${company},\n\nI am writing to express my enthusiastic interest in the ${jobTitle} position at ${company}. With a solid foundation in modern software engineering, clean code practices, and scalable application development, I am eager to contribute to your team's ongoing success.\n\nThroughout my background, I have focused on delivering reliable full-stack solutions, designing responsive interfaces, and architecting efficient backend services. My experience with continuous improvement and modern technology stacks aligns closely with the goals of ${company}.\n\nThank you for considering my application. I welcome the opportunity to discuss how my skill set and dedication can support ${company}'s upcoming milestones.\n\nSincerely,\n${candidateName || 'Candidate'}`
        }
      };
    }
  },

  // Generate interview question bank
  generateInterviewPrep: async (jobTitle, company, difficulty = 'Medium') => {
    try {
      const response = await aiApiClient.post('/api/interviews/generate', { jobTitle, company, difficulty });
      return response.data;
    } catch (err) {
      logger.warn(`AI Microservice generateInterviewPrep failed: ${err.message}. Using fallback question bank.`);
      return {
        success: true,
        data: {
          questions: [
            {
              category: 'Technical',
              difficulty,
              question: `How would you architect a scalable RESTful API in ${jobTitle} to handle high concurrent traffic?`,
              starFramework: {
                situation: 'A growing user base caused backend bottlenecks and latency spikes.',
                task: 'Redesign the API caching and database querying strategy.',
                action: 'Implemented Redis caching, optimized indexing in MongoDB, and configured connection pooling.',
                result: 'Reduced average response latency from 850ms to 95ms under peak loads.'
              },
              modelAnswer: 'A robust architecture utilizes layered services, database indexing, caching strategies via Redis, and stateless token-based authorization.',
              tips: 'Discuss connection pooling, pagination, and circuit breaker patterns.'
            },
            {
              category: 'Behavioral',
              difficulty: 'Medium',
              question: 'Describe a time when you disagreed with a technical design decision. How did you resolve it?',
              starFramework: {
                situation: 'The team was divided between using a monolithic vs microservice setup.',
                task: 'Align the team on a maintainable roadmap within tight deadlines.',
                action: 'Created a proof-of-concept benchmark and held a data-driven technical review.',
                result: 'Adopted a modular monorepo that accelerated time-to-market by 3 weeks.'
              },
              modelAnswer: 'Focus on communication, objective metrics, and shared project objectives rather than personal preferences.',
              tips: 'Emphasize constructive collaboration and respect for consensus.'
            },
            {
              category: 'HR',
              difficulty: 'Easy',
              question: `Why are you interested in joining ${company || 'our company'} for the ${jobTitle} role?`,
              starFramework: null,
              modelAnswer: `I admire ${company || 'your team'}'s commitment to innovation and customer-focused engineering. My skills in full-stack engineering position me to make an immediate impact on your core product initiatives.`,
              tips: 'Demonstrate company research and personal passion for the industry.'
            }
          ]
        }
      };
    }
  },

  // Evaluate interactive mock interview answer
  evaluateMockAnswer: async (question, userAnswer, role, questionNumber, totalQuestions) => {
    try {
      const response = await aiApiClient.post('/api/interviews/evaluate', {
        question,
        userAnswer,
        role,
        questionNumber,
        totalQuestions
      });
      return response.data;
    } catch (err) {
      logger.warn(`AI Microservice evaluateMockAnswer fallback: ${err.message}`);
      const wordCount = (userAnswer || '').split(/\s+/).length;
      const score = Math.min(95, Math.max(55, Math.round(50 + wordCount * 0.8)));
      return {
        success: true,
        data: {
          scores: {
            relevance: Math.min(95, score + 2),
            technicalAccuracy: Math.min(90, score),
            completeness: Math.min(88, score - 3),
            clarity: 92,
            communicationStructure: 85,
            overall: score
          },
          feedback: 'Solid answer addressing key points. Expanding on specific real-world metrics and edge-case handling would make your response stand out even more.',
          suggestedModelAnswer: `In approaching this challenge, I first clarify the core system constraints, structure my solution using the STAR framework, and conclude with verified metrics.`,
          nextQuestion: questionNumber < totalQuestions ? `Can you describe how you handle error logging, monitoring, and debugging in production environments for ${role}?` : null
        }
      };
    }
  }
};

module.exports = aiService;
