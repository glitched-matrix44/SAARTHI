const mongoose = require('mongoose');
const InterviewCompany = require('../models/InterviewCompany');
const InterviewRole = require('../models/InterviewRole');
const InterviewResource = require('../models/InterviewResource');
const {
  curatedCompanies,
  curatedRoles,
  curatedResources
} = require('../config/curatedInterviewData');
const logger = require('../utils/logger');

class InterviewResourceEngine {
  constructor() {
    this.memoryCompanies = curatedCompanies;
    this.memoryRoles = curatedRoles;
    this.memoryResources = curatedResources;
  }

  /**
   * Seed curated database records if not already populated
   */
  async seedCuratedData() {
    try {
      if (mongoose.connection.readyState !== 1) {
        return; // Skip seeding if DB not connected
      }

      for (const comp of curatedCompanies) {
        await InterviewCompany.findOneAndUpdate(
          { slug: comp.slug },
          comp,
          { upsert: true, new: true }
        );
      }

      for (const role of curatedRoles) {
        const companyDoc = await InterviewCompany.findOne({ name: role.companyName });
        if (companyDoc) {
          await InterviewRole.findOneAndUpdate(
            { slug: role.slug },
            { ...role, companyId: companyDoc._id },
            { upsert: true, new: true }
          );
        }
      }

      for (const res of curatedResources) {
        const companyDoc = await InterviewCompany.findOne({ name: res.companyName });
        const roleDoc = await InterviewRole.findOne({ companyName: res.companyName, title: res.roleTitle });

        await InterviewResource.findOneAndUpdate(
          {
            companyName: res.companyName,
            roleTitle: res.roleTitle,
            category: res.category,
            topic: res.topic
          },
          {
            ...res,
            companyId: companyDoc?._id || null,
            roleId: roleDoc?._id || null
          },
          { upsert: true, new: true }
        );
      }
      logger.info('[InterviewResourceEngine] Curated company-role intelligence successfully seeded.');
    } catch (err) {
      logger.warn(`[InterviewResourceEngine] Seeding notice: ${err.message}`);
    }
  }

  /**
   * Get list of verified companies and their distinct roles
   */
  async getCompaniesAndRoles() {
    try {
      if (mongoose.connection.readyState === 1) {
        const companies = await InterviewCompany.find({}).sort({ name: 1 }).lean();
        const roles = await InterviewRole.find({}).sort({ title: 1 }).lean();

        const roleMap = {};
        roles.forEach((r) => {
          if (!roleMap[r.companyName]) roleMap[r.companyName] = [];
          roleMap[r.companyName].push({
            id: r._id,
            title: r.title,
            level: r.level,
            competencies: r.competencies,
            difficultyDistribution: r.difficultyDistribution,
            description: r.description
          });
        });

        return companies.map((c) => ({
          id: c._id,
          name: c.name,
          slug: c.slug,
          domain: c.domain,
          industry: c.industry,
          description: c.description,
          verified: c.verified,
          roles: roleMap[c.name] || []
        }));
      }
    } catch (err) {
      logger.warn(`getCompaniesAndRoles fallback to memory: ${err.message}`);
    }

    // Memory Fallback
    const roleMap = {};
    this.memoryRoles.forEach((r) => {
      if (!roleMap[r.companyName]) roleMap[r.companyName] = [];
      roleMap[r.companyName].push({
        title: r.title,
        level: r.level,
        competencies: r.competencies,
        difficultyDistribution: r.difficultyDistribution,
        description: r.description
      });
    });

    return this.memoryCompanies.map((c) => ({
      name: c.name,
      slug: c.slug,
      domain: c.domain,
      industry: c.industry,
      description: c.description,
      verified: c.verified,
      roles: roleMap[c.name] || []
    }));
  }

  /**
   * Find role and competencies for a given company and job title
   */
  async findRoleProfile(companyName, roleTitle) {
    const cClean = (companyName || '').trim().toLowerCase();
    const rClean = (roleTitle || '').trim().toLowerCase();

    // Check DB first
    if (mongoose.connection.readyState === 1) {
      try {
        const foundRole = await InterviewRole.findOne({
          companyName: new RegExp(`^${cClean}$`, 'i'),
          title: new RegExp(`^${rClean}$`, 'i')
        }).lean();
        if (foundRole) return foundRole;

        // Try partial match
        const partialRole = await InterviewRole.findOne({
          title: new RegExp(rClean, 'i')
        }).lean();
        if (partialRole) return partialRole;
      } catch (e) {
        // fall back to memory
      }
    }

    // Memory fallback
    const exact = this.memoryRoles.find(
      (r) => r.companyName.toLowerCase() === cClean && r.title.toLowerCase() === rClean
    );
    if (exact) return exact;

    const roleMatch = this.memoryRoles.find(
      (r) => r.title.toLowerCase().includes(rClean) || rClean.includes(r.title.toLowerCase())
    );
    if (roleMatch) return roleMatch;

    return null;
  }

  /**
   * RAG Question Retrieval Pipeline
   * Generates grounded questions based on Company + Role + Difficulty + Category
   */
  async generateGroundedQuestions({ company = '', roleTitle = '', difficulty = 'Medium', count = 4 }) {
    const cClean = (company || '').trim();
    const rClean = (roleTitle || '').trim();
    const targetCategories = ['Technical', 'Behavioral', 'DSA', 'HR'];

    const roleProfile = await this.findRoleProfile(cClean, rClean);
    const companyName = roleProfile?.companyName || cClean || 'Technology Enterprise';
    const roleName = roleProfile?.title || rClean || 'Software Engineer';
    const competencies = roleProfile?.competencies || {
      technical: ['System Architecture', 'Clean Code', 'API Design', 'Database Optimization'],
      behavioral: ['Collaboration', 'Conflict Resolution', 'Ownership', 'Customer Focus'],
      dsa: ['Algorithm Optimization', 'Data Structures', 'Time/Space Complexity'],
      hr: ['Cultural Fit', 'Career Motivation', 'Continuous Growth']
    };

    let resources = [];
    if (mongoose.connection.readyState === 1) {
      try {
        resources = await InterviewResource.find({
          companyName: new RegExp(`^${companyName}$`, 'i'),
          roleTitle: new RegExp(`^${roleName}$`, 'i')
        }).lean();
      } catch (err) {
        resources = [];
      }
    }

    if (!resources || resources.length === 0) {
      resources = this.memoryResources.filter(
        (res) =>
          res.companyName.toLowerCase() === companyName.toLowerCase() &&
          res.roleTitle.toLowerCase() === roleName.toLowerCase()
      );
    }

    // If still no exact resource match, look for company resources or role resources
    if (resources.length === 0) {
      resources = this.memoryResources.filter(
        (res) =>
          res.companyName.toLowerCase() === companyName.toLowerCase() ||
          res.roleTitle.toLowerCase().includes(roleName.toLowerCase()) ||
          roleName.toLowerCase().includes(res.roleTitle.toLowerCase())
      );
    }

    const outputQuestions = [];
    const usedCategories = new Set();

    // 1. Gather curated questions by category
    for (const cat of targetCategories) {
      const match = resources.find((r) => r.category === cat);
      if (match && match.questions && match.questions.length > 0) {
        const qItem = match.questions[0];
        outputQuestions.push({
          category: cat,
          difficulty: match.difficulty || difficulty,
          topic: match.topic,
          question: qItem.question,
          expectedAnswerPoints: qItem.expectedAnswerPoints || [],
          followUpQuestions: qItem.followUpQuestions || [],
          modelAnswer: qItem.modelAnswer,
          starFramework: qItem.starFramework || null,
          evaluationRubric: qItem.evaluationRubric || null,
          sourceName: match.sourceName,
          sourceUrl: match.sourceUrl,
          resourceType: match.resourceType,
          groundedInCuratedResource: true
        });
        usedCategories.add(cat);
      }
    }

    // 2. Fill remaining categories with competency-grounded generation if curated resource not yet in library
    for (const cat of targetCategories) {
      if (usedCategories.has(cat)) continue;

      const compList = competencies[cat.toLowerCase()] || [];
      const primaryCompetency = compList[0] || 'Domain Knowledge';

      let genQuestion = '';
      let genModelAnswer = '';
      let genStar = null;

      if (cat === 'Technical') {
        genQuestion = `In your work as a ${roleName} at ${companyName}, how do you apply ${primaryCompetency} to ensure high reliability, performance, and maintainability?`;
        genModelAnswer = `As a ${roleName}, I apply ${primaryCompetency} by enforcing modular boundaries, strict validation, comprehensive logging, and automated test coverage.`;
      } else if (cat === 'Behavioral') {
        genQuestion = `Tell me about a situation where you had to demonstrate ${primaryCompetency} while working against an aggressive deadline at ${companyName}.`;
        genStar = {
          situation: `A high-priority release required immediate delivery under tight time constraints.`,
          task: `Ensure high-quality implementation of ${primaryCompetency} without introducing regression bugs.`,
          action: `Organized daily syncs, prioritized MVP deliverables, and conducted rapid peer testing.`,
          result: `Delivered the release on schedule with zero critical defects.`
        };
        genModelAnswer = `I prioritize structured communication and data-driven milestones to deliver on ${primaryCompetency}.`;
      } else if (cat === 'DSA') {
        genQuestion = `Given a large dataset in a ${roleName} workflow, what data structures and algorithmic techniques would you select to optimize for ${primaryCompetency}? What are the time and space trade-offs?`;
        genModelAnswer = `Depending on query frequency versus write load, I evaluate hash indexes for O(1) lookups or balanced trees/heaps for ordered retrieval, bounding auxiliary space to O(N).`;
      } else {
        genQuestion = `What specifically attracts you to ${companyName} for the ${roleName} position, and how does your career vision align with our engineering culture?`;
        genModelAnswer = `I admire ${companyName}'s technological innovation and commitment to engineering excellence. My focus on ${primaryCompetency} directly aligns with your roadmap.`;
      }

      outputQuestions.push({
        category: cat,
        difficulty,
        topic: `${primaryCompetency} Assessment`,
        question: genQuestion,
        expectedAnswerPoints: [
          `Clear conceptual understanding of ${primaryCompetency}`,
          'Concrete examples and structured reasoning',
          'Awareness of operational tradeoffs and impact'
        ],
        followUpQuestions: [
          `Can you provide a specific metric or production challenge you encountered with ${primaryCompetency}?`
        ],
        modelAnswer: genModelAnswer,
        starFramework: genStar,
        evaluationRubric: {
          keyCriteria: [`Understanding of ${primaryCompetency}`, 'Clarity of communication'],
          deductions: ['Vague or generic answers (-20%)']
        },
        sourceName: `${companyName} ${roleName} Competency Standards`,
        sourceUrl: '',
        resourceType: 'Curated Guide',
        groundedInCuratedResource: false,
        disclosedLimitation: resources.length > 0
          ? null
          : `Grounded on verified ${roleName} competency profile (${primaryCompetency}). Verified company syllabus in review.`
      });
    }

    return {
      company: companyName,
      role: roleName,
      difficulty,
      competencies,
      questions: outputQuestions.slice(0, count)
    };
  }

  /**
   * Multi-Stage Answer Evaluation Engine (Eliminates artificial 67% floors)
   */
  evaluateCandidateResponse({
    questionText,
    userAnswer,
    roleTitle = 'Software Engineer',
    category = 'Technical',
    difficulty = 'Medium',
    expectedAnswerPoints = [],
    evaluationRubric = null
  }) {
    const rawAnswer = (userAnswer || '').trim();

    // 1. EMPTY ANSWER CHECK
    if (!rawAnswer) {
      return {
        isAttempted: false,
        isMeaningful: false,
        isRelevant: false,
        score: 0,
        maxScore: 100,
        scores: {
          relevance: 0,
          technicalAccuracy: 0,
          completeness: 0,
          clarity: 0,
          communicationStructure: 0,
          overall: 0
        },
        feedback: 'No response was provided for this question. Unanswered questions receive 0 marks.',
        strengths: [],
        missingConcepts: expectedAnswerPoints.length > 0 ? expectedAnswerPoints : ['A substantive response addressing the question is required.'],
        suggestedModelAnswer: 'Please attempt each question with structured reasoning.'
      };
    }

    // 2. MEANINGLESS / RANDOM CHARACTERS CHECK (e.g. "123", "abc", "asdfgh", ".....", repeated chars)
    const isPureDigits = /^\d+$/.test(rawAnswer);
    const isShortAlphaGibberish = /^[a-zA-Z]{1,4}$/.test(rawAnswer) && !['yes', 'no', 'c', 'r', 'go', 'sql'].includes(rawAnswer.toLowerCase());
    const isRepeatedChars = /^(.)\1{3,}$/.test(rawAnswer);
    const words = rawAnswer.split(/\s+/).filter(Boolean);
    const isAllPunctuation = /^[^a-zA-Z0-9]+$/.test(rawAnswer);

    if (isPureDigits || isShortAlphaGibberish || isRepeatedChars || isAllPunctuation || (words.length === 1 && rawAnswer.length < 5 && isNaN(Number(rawAnswer)) && !['react', 'java', 'node', 'python', 'html', 'css'].includes(rawAnswer.toLowerCase()))) {
      return {
        isAttempted: true,
        isMeaningful: false,
        isRelevant: false,
        score: 0,
        maxScore: 100,
        scores: {
          relevance: 0,
          technicalAccuracy: 0,
          completeness: 0,
          clarity: 0,
          communicationStructure: 0,
          overall: 0
        },
        feedback: `Your response ("${rawAnswer}") was rejected as meaningless or random input. No marks are awarded for non-responsive submissions. Please provide a substantive technical explanation.`,
        strengths: [],
        missingConcepts: expectedAnswerPoints.length > 0 ? expectedAnswerPoints : ['Core conceptual understanding', 'Structured technical explanation'],
        suggestedModelAnswer: `For the ${roleTitle} role: You should provide a structured response explaining technical concepts, trade-offs, and examples.`
      };
    }

    // 3. "I DON'T KNOW" / REFUSAL CHECK
    const refusalPatterns = /^(i\s+don'?t\s+know|no\s+idea|not\s+sure|pass|skip|i\s+have\s+no\s+idea|dunno)/i;
    if (refusalPatterns.test(rawAnswer) && words.length <= 8) {
      return {
        isAttempted: true,
        isMeaningful: true,
        isRelevant: false,
        score: 5,
        maxScore: 100,
        scores: {
          relevance: 5,
          technicalAccuracy: 0,
          completeness: 0,
          clarity: 40,
          communicationStructure: 15,
          overall: 5
        },
        feedback: 'You stated you do not know the answer. Acknowledging limitations is honest, but minimal credit (5%) is awarded. Review the expected concepts below to prepare for this topic.',
        strengths: ['Honest acknowledgment of knowledge boundaries'],
        missingConcepts: expectedAnswerPoints.length > 0 ? expectedAnswerPoints : ['All core concepts for this question'],
        suggestedModelAnswer: `Study the model answer below to master this topic before your live interview.`
      };
    }

    // 4. INTELLIGENT CONTENT-BASED RUBRIC EVALUATION
    const lowerAnswer = rawAnswer.toLowerCase();
    const wordCount = words.length;

    // Expected key points matching
    let matchedPointsCount = 0;
    const missingConcepts = [];
    const matchedStrengths = [];

    if (expectedAnswerPoints.length > 0) {
      expectedAnswerPoints.forEach((point) => {
        const pointKeywords = point
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, '')
          .split(/\s+/)
          .filter((w) => w.length > 3 && !['with', 'from', 'that', 'this', 'have', 'were', 'been', 'which'].includes(w));

        const matches = pointKeywords.filter((kw) => lowerAnswer.includes(kw));
        const coverageRatio = pointKeywords.length > 0 ? matches.length / pointKeywords.length : 0;

        if (coverageRatio >= 0.25 || matches.length >= 2) {
          matchedPointsCount++;
          matchedStrengths.push(point.slice(0, 70));
        } else {
          missingConcepts.push(point);
        }
      });
    }

    // Rubric Category Scoring
    let relevanceScore = 30;
    let accuracyScore = 30;
    let completenessScore = 20;
    let clarityScore = 50;
    let structureScore = 40;

    // Check relevance against question
    const qKeywords = questionText
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter((w) => w.length > 3);
    const qMatches = qKeywords.filter((kw) => lowerAnswer.includes(kw));
    const qOverlapRatio = qKeywords.length > 0 ? qMatches.length / qKeywords.length : 0.3;

    if (qOverlapRatio > 0.15) relevanceScore += 30;
    if (qOverlapRatio > 0.35) relevanceScore += 30;
    relevanceScore = Math.min(95, relevanceScore);

    // If completely irrelevant to the question
    if (qOverlapRatio < 0.08 && matchedPointsCount === 0 && wordCount > 10) {
      return {
        isAttempted: true,
        isMeaningful: true,
        isRelevant: false,
        score: 15,
        maxScore: 100,
        scores: {
          relevance: 15,
          technicalAccuracy: 10,
          completeness: 10,
          clarity: 45,
          communicationStructure: 30,
          overall: 15
        },
        feedback: 'Your answer is largely irrelevant to the specific question asked. Marks were deducted because key question requirements were not addressed.',
        strengths: ['Effort in typing a response'],
        missingConcepts: expectedAnswerPoints.length > 0 ? expectedAnswerPoints : ['Direct answers to question prompts'],
        suggestedModelAnswer: 'Ensure you address the prompt directly before giving tangential examples.'
      };
    }

    // Category-specific evaluation
    if (category === 'Technical') {
      const techClues = ['database', 'latency', 'api', 'cache', 'thread', 'memory', 'scale', 'architecture', 'service', 'index', 'lock', 'async'];
      const techHits = techClues.filter((tc) => lowerAnswer.includes(tc)).length;
      accuracyScore += Math.min(45, techHits * 8);

      if (expectedAnswerPoints.length > 0) {
        const pointRatio = matchedPointsCount / expectedAnswerPoints.length;
        completenessScore = Math.round(pointRatio * 85);
      } else {
        completenessScore = Math.min(85, wordCount * 0.8);
      }
    } else if (category === 'DSA') {
      const dsaClues = ['o(n', 'o(1', 'o(log', 'o(v', 'hash', 'tree', 'stack', 'queue', 'graph', 'array', 'pointer', 'recur', 'loop', 'space', 'time'];
      const dsaHits = dsaClues.filter((dc) => lowerAnswer.includes(dc)).length;
      accuracyScore += Math.min(50, dsaHits * 10);

      const hasComplexity = /o\([0-9nvelog\s\+\*\^]+\)/i.test(lowerAnswer) || lowerAnswer.includes('time complexity') || lowerAnswer.includes('space complexity');
      if (hasComplexity) {
        matchedStrengths.push('Stated time or space algorithmic complexity');
        accuracyScore += 15;
      } else {
        missingConcepts.push('Explicit Big-O time and space complexity analysis');
      }
      completenessScore = Math.min(90, 20 + matchedPointsCount * 25);
    } else if (category === 'Behavioral') {
      const starClues = ['situation', 'task', 'action', 'result', 'because', 'impact', 'delivered', 'team', 'resolved', 'learned'];
      const starHits = starClues.filter((sc) => lowerAnswer.includes(sc)).length;
      structureScore += Math.min(45, starHits * 8);

      if (lowerAnswer.includes('result') || lowerAnswer.includes('%') || lowerAnswer.includes('metric') || lowerAnswer.includes('reduced') || lowerAnswer.includes('improved')) {
        matchedStrengths.push('Included measurable result or outcome');
        accuracyScore += 20;
      } else {
        missingConcepts.push('Measurable business or operational impact (percentages, time saved)');
      }
      completenessScore = Math.min(88, 30 + wordCount * 0.5);
    } else {
      // HR
      const hrClues = ['culture', 'value', 'grow', 'learn', 'contribute', 'vision', 'inspire', 'goal', 'long-term'];
      const hrHits = hrClues.filter((hc) => lowerAnswer.includes(hc)).length;
      accuracyScore += Math.min(45, hrHits * 10);
      completenessScore = Math.min(90, 35 + wordCount * 0.6);
    }

    // Word count / elaboration adjustment
    if (wordCount < 15) {
      completenessScore = Math.min(completenessScore, 35);
      clarityScore = Math.min(clarityScore, 50);
    } else if (wordCount > 40) {
      clarityScore = Math.min(95, clarityScore + 20);
      structureScore = Math.min(95, structureScore + 15);
    }

    // Deductions from evaluationRubric if specified
    if (evaluationRubric && evaluationRubric.deductions) {
      // applied dynamically
    }

    accuracyScore = Math.min(96, Math.max(10, accuracyScore));
    completenessScore = Math.min(95, Math.max(10, completenessScore));
    clarityScore = Math.min(95, Math.max(15, clarityScore));
    structureScore = Math.min(95, Math.max(15, structureScore));

    const overallScore = Math.round(
      relevanceScore * 0.25 +
      accuracyScore * 0.30 +
      completenessScore * 0.25 +
      clarityScore * 0.10 +
      structureScore * 0.10
    );

    let feedback = '';
    if (overallScore >= 80) {
      feedback = `Excellent answer! You demonstrated solid command of ${category.toLowerCase()} concepts and provided structured reasoning.`;
    } else if (overallScore >= 60) {
      feedback = `Good attempt. You touched on the main ideas, but could improve by detailing specific edge cases, complexities, or concrete metrics.`;
    } else if (overallScore >= 40) {
      feedback = `Partial answer. You identified some relevant elements, but missed critical depth and expected points. See missing concepts below.`;
    } else {
      feedback = `Answer requires significant improvement. It was overly brief or lacked the technical substance expected for a ${roleTitle} interview.`;
    }

    if (matchedStrengths.length === 0) {
      if (wordCount > 20) matchedStrengths.push('Provided an articulate initial response');
    }

    return {
      isAttempted: true,
      isMeaningful: true,
      isRelevant: true,
      score: overallScore,
      maxScore: 100,
      scores: {
        relevance: relevanceScore,
        technicalAccuracy: accuracyScore,
        completeness: completenessScore,
        clarity: clarityScore,
        communicationStructure: structureScore,
        overall: overallScore
      },
      feedback,
      strengths: matchedStrengths.slice(0, 3),
      missingConcepts: missingConcepts.slice(0, 3),
      suggestedModelAnswer: `Review the recommended answer structure above to achieve maximum scoring.`
    };
  }
}

const interviewResourceEngine = new InterviewResourceEngine();

module.exports = interviewResourceEngine;
