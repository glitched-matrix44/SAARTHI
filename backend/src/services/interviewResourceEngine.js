const mongoose = require('mongoose');
const InterviewCompany = require('../models/InterviewCompany');
const InterviewRole = require('../models/InterviewRole');
const InterviewResource = require('../models/InterviewResource');
const {
  curatedCompanies,
  curatedRoles,
  curatedResources
} = require('../config/curatedInterviewData');
const { detectRoleBank } = require('../config/roleQuestionBanks');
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
  async generateGroundedQuestions({ company = '', roleTitle = '', difficulty = 'Medium', count = 10 }) {
    const cClean = (company || '').trim();
    const rClean = (roleTitle || '').trim();
    const roleBank = detectRoleBank(rClean);
    const roleProfile = await this.findRoleProfile(cClean, rClean);

    // Never leak a curated company name (e.g. "Google") when the user left Company blank
    const companyName = cClean;
    const roleName = rClean || roleProfile?.title || roleBank.label;
    const competencies = roleProfile?.competencies || roleBank.competencies;

    let resources = [];
    if (mongoose.connection.readyState === 1 && companyName) {
      try {
        resources = await InterviewResource.find({
          companyName: new RegExp(`^${companyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
          roleTitle: new RegExp(`^${roleName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
        }).lean();
      } catch (err) {
        resources = [];
      }
    }

    if ((!resources || resources.length === 0) && companyName) {
      resources = this.memoryResources.filter(
        (res) =>
          res.companyName.toLowerCase() === companyName.toLowerCase() &&
          res.roleTitle.toLowerCase() === roleName.toLowerCase()
      );
    }

    const outputQuestions = [];
    const seenQuestions = new Set();

    const addQuestion = (q) => {
      const key = (q.question || '').toLowerCase().trim();
      if (!key || seenQuestions.has(key)) return;
      seenQuestions.add(key);
      outputQuestions.push(q);
    };

    // 1. Add exact company-role curated questions when available
    for (const match of resources) {
      for (const qItem of (match.questions || [])) {
        addQuestion({
          category: match.category,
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
          resourceType: match.resourceType || 'Curated Guide',
          groundedInCuratedResource: true
        });
      }
    }

    // 2. Fill using authentic, domain-specific role question bank (ZERO Mad-Libs templates)
    for (const bankQ of roleBank.questions) {
      addQuestion({
        category: bankQ.category,
        difficulty: bankQ.difficulty || difficulty,
        topic: bankQ.topic,
        question: bankQ.question,
        expectedAnswerPoints: bankQ.expectedAnswerPoints || [],
        followUpQuestions: bankQ.followUpQuestions || [],
        modelAnswer: bankQ.modelAnswer,
        starFramework: bankQ.starFramework || null,
        evaluationRubric: {
          keyCriteria: bankQ.expectedAnswerPoints || [],
          deductions: ['Missing technical accuracy or trade-offs', 'Vague or superficial answer']
        },
        sourceName: bankQ.sourceName,
        sourceUrl: bankQ.sourceUrl,
        resourceType: bankQ.resourceType || 'Official Docs',
        groundedInCuratedResource: true
      });
    }

    // Sort lightly so requested difficulty appears first while preserving category variety
    const diffRank = (q) => (q.difficulty === difficulty ? 0 : 1);
    outputQuestions.sort((a, b) => diffRank(a) - diffRank(b));

    return {
      company: companyName || 'General',
      role: roleName,
      difficulty,
      competencies,
      questions: outputQuestions.slice(0, Math.max(4, count))
    };
  }

  /**
   * Brutally strict 0–100 Answer Evaluation Engine (ZERO inflated baseline floors).
   * - Technical Accuracy (40%)
   * - Depth & Completeness (30%)
   * - Clarity & Structure / STAR (20%)
   * - Real-World Trade-offs / Edge Cases (10%)
   */
  evaluateCandidateResponse({
    questionText,
    userAnswer,
    roleTitle = 'Software Engineer',
    category = 'Technical',
    difficulty = 'Medium',
    expectedAnswerPoints = []
  }) {
    const rawAnswer = (userAnswer || '').trim();

    const zeroResponse = (isAttempted, isMeaningful, feedback, missingConcepts) => ({
      isAttempted,
      isMeaningful,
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
      feedback,
      strengths: [],
      missingConcepts: missingConcepts.length > 0 ? missingConcepts : ['Substantive technical explanation covering core concepts and trade-offs'],
      suggestedModelAnswer: null
    });

    // 1. EMPTY ANSWER
    if (!rawAnswer) {
      return zeroResponse(
        false,
        false,
        'No response was submitted. Unanswered questions receive 0 / 100.',
        expectedAnswerPoints
      );
    }

    const words = rawAnswer.split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    const lowerAnswer = rawAnswer.toLowerCase();

    // 2. MEANINGLESS / GIBBERISH / PUNCTUATION
    const isPureDigits = /^\d+$/.test(rawAnswer);
    const isRepeatedChars = /^(.)\1{3,}$/.test(rawAnswer);
    const isAllPunctuation = /^[^a-zA-Z0-9]+$/.test(rawAnswer);
    const isShortGibberish = wordCount === 1 && rawAnswer.length <= 5 && !/^(yes|no|idk|pass)$/i.test(rawAnswer);

    if (isPureDigits || isRepeatedChars || isAllPunctuation || isShortGibberish) {
      return zeroResponse(
        true,
        false,
        `Rejected "${rawAnswer}" as non-substantive input. Score: 0 / 100.`,
        expectedAnswerPoints
      );
    }

    // 3. "I DON'T KNOW" / SKIP / REFUSAL
    if (/^(i\s+don'?t\s+know|idk|no\s+idea|not\s+sure|pass|skip|i\s+have\s+no\s+idea|dunno|blank|none)\b/i.test(rawAnswer) && wordCount <= 10) {
      return {
        isAttempted: true,
        isMeaningful: true,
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
        feedback: 'Honest admission, but no technical content was provided. Score: 0 / 100. Review the ideal answer and missing concepts below.',
        strengths: [],
        missingConcepts: expectedAnswerPoints.length > 0 ? expectedAnswerPoints : ['Core concepts required to answer this question'],
        suggestedModelAnswer: null
      };
    }

    // 4. Keyword & Expected-Concept Extraction (start EVERY dimension at 0)
    const stopWords = new Set(['with', 'from', 'that', 'this', 'have', 'were', 'been', 'which', 'what', 'when', 'where', 'your', 'about', 'into', 'more', 'than', 'using', 'would', 'could', 'should', 'explain', 'describe', 'give', 'tell', 'like', 'just', 'very', 'some', 'make', 'good', 'well', 'also', 'they', 'them', 'their', 'there', 'then', 'does', 'doing']);

    let matchedPointsCount = 0;
    const missingConcepts = [];
    const matchedStrengths = [];

    if (expectedAnswerPoints.length > 0) {
      for (const point of expectedAnswerPoints) {
        const pointKeywords = point
          .toLowerCase()
          .replace(/[^a-z0-9\s\-]/g, ' ')
          .split(/\s+/)
          .filter((w) => w.length >= 3 && !stopWords.has(w));
        const uniquePts = [...new Set(pointKeywords)];
        const hits = uniquePts.filter((kw) => lowerAnswer.includes(kw));
        const ratio = uniquePts.length > 0 ? hits.length / uniquePts.length : 0;

        if (ratio >= 0.30 || hits.length >= 2) {
          matchedPointsCount += 1;
          matchedStrengths.push(point.slice(0, 80));
        } else {
          missingConcepts.push(point);
        }
      }
    }

    const qKeywords = [...new Set(
      (questionText || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 4 && !stopWords.has(w))
    )];
    const qHits = qKeywords.filter((kw) => lowerAnswer.includes(kw)).length;
    const qRatio = qKeywords.length > 0 ? qHits / qKeywords.length : 0;

    // 5. Strict rejection of ultra-brief 1-line / fluff / irrelevant answers (0–15 / 100)
    const conceptRatio = expectedAnswerPoints.length > 0 ? matchedPointsCount / expectedAnswerPoints.length : qRatio;
    if (matchedPointsCount === 0 && qRatio < 0.12 && wordCount < 30) {
      return {
        isAttempted: true,
        isMeaningful: true,
        isRelevant: false,
        score: Math.min(10, wordCount > 8 ? 8 : 5),
        maxScore: 100,
        scores: {
          relevance: Math.min(15, Math.round(qRatio * 100)),
          technicalAccuracy: 0,
          completeness: 0,
          clarity: wordCount >= 6 ? 15 : 5,
          communicationStructure: 0,
          overall: Math.min(10, wordCount > 8 ? 8 : 5)
        },
        feedback: `Superficial or irrelevant response (${wordCount} words) with zero expected concepts covered. Score reflects minimal effort and missing technical accuracy.`,
        strengths: [],
        missingConcepts: expectedAnswerPoints.length > 0 ? expectedAnswerPoints : ['Directly answer the prompt with specific technical concepts'],
        suggestedModelAnswer: null
      };
    }

    // 6. Strict 0–100 Weighted Rubric (starting strictly at 0!)
    // Technical Accuracy (40%): driven by expected concepts covered + domain terms
    let accuracyScore = Math.round(conceptRatio * 80 + Math.min(20, qRatio * 40));
    if (wordCount < 12) accuracyScore = Math.min(accuracyScore, 20);
    if (wordCount < 25 && matchedPointsCount === 0) accuracyScore = Math.min(accuracyScore, 15);

    // Depth & Completeness (30%): concept coverage + meaningful elaboration
    let depthScore = expectedAnswerPoints.length > 0
      ? Math.round((matchedPointsCount / expectedAnswerPoints.length) * 75)
      : Math.round(qRatio * 60);
    if (wordCount >= 60) depthScore += 25;
    else if (wordCount >= 35) depthScore += 15;
    else if (wordCount >= 20) depthScore += 8;
    if (wordCount < 15) depthScore = Math.min(depthScore, 15);

    // Clarity & Structure / STAR (20%)
    let clarityScore = 0;
    if (wordCount >= 15) clarityScore += 25;
    if (wordCount >= 35) clarityScore += 25;
    if (/[.;\n]/.test(rawAnswer)) clarityScore += 15;
    if (category === 'Behavioral') {
      const starTerms = ['situation', 'task', 'action', 'result', 'outcome', 'because', 'resolved', 'reduced', 'improved', 'launched', 'led', '%'];
      const starHits = starTerms.filter((t) => lowerAnswer.includes(t)).length;
      clarityScore += Math.min(35, starHits * 7);
    } else {
      const structTerms = ['first', 'second', 'because', 'therefore', 'however', 'whereas', 'for example', 'specifically', 'in practice'];
      const structHits = structTerms.filter((t) => lowerAnswer.includes(t)).length;
      clarityScore += Math.min(35, structHits * 10);
    }
    if (wordCount < 12) clarityScore = Math.min(clarityScore, 15);

    // Real-World Trade-offs & Edge Cases (10%)
    let tradeoffScore = 0;
    const tradeoffTerms = ['trade-off', 'tradeoff', 'complexity', 'edge case', 'o(n', 'o(1', 'o(log', 'latency', 'memory', 'scale', 'bottleneck', 'failure', 'fallback', 'timeout', 'cost', 'security', 'null', 'empty', 'duplicate', 'skew', 'overfit', 'underfit', 'drift', 'race condition', 'stale', 'evict', 'accessibility', '%'];
    const tradeoffHits = tradeoffTerms.filter((t) => lowerAnswer.includes(t)).length;
    tradeoffScore = Math.min(100, tradeoffHits * 25);

    // Category-specific missing guidance
    if (category === 'DSA' && !/o\([0-9nvelogk\s+\-*^]+\)/i.test(lowerAnswer)) {
      missingConcepts.push('Explicit Big-O time and space complexity bounds');
    }
    if (category === 'Behavioral' && !/\b(result|outcome|impact|%|reduced|improved|increased)\b/i.test(lowerAnswer)) {
      missingConcepts.push('Quantified Result/impact (STAR method)');
    }
    if (tradeoffHits === 0) {
      missingConcepts.push('Real-world trade-offs, scalability constraints, or edge cases');
    }

    accuracyScore = Math.max(0, Math.min(100, accuracyScore));
    depthScore = Math.max(0, Math.min(100, depthScore));
    clarityScore = Math.max(0, Math.min(100, clarityScore));
    tradeoffScore = Math.max(0, Math.min(100, tradeoffScore));

    let overallScore = Math.round(
      accuracyScore * 0.40 +
      depthScore * 0.30 +
      clarityScore * 0.20 +
      tradeoffScore * 0.10
    );

    // Hard cap for very short answers (< 15 words) — never award 50% for a 1-sentence reply
    if (wordCount < 15) {
      overallScore = Math.min(overallScore, 15);
    }

    // Reserve 80+ strictly for thorough, accurate answers covering trade-offs/edge cases
    if (tradeoffHits === 0 || (expectedAnswerPoints.length > 0 && conceptRatio < 0.70)) {
      overallScore = Math.min(overallScore, 78);
    }

    let feedback = '';
    if (overallScore >= 80) {
      feedback = `Strong answer (${overallScore}/100). You covered core technical concepts accurately with clear structure and real-world trade-offs.`;
    } else if (overallScore >= 55) {
      feedback = `Moderate answer (${overallScore}/100). Core direction is right, but key technical details, complexity bounds, or trade-offs were missing.`;
    } else if (overallScore >= 25) {
      feedback = `Weak answer (${overallScore}/100). Missing major expected concepts and sufficient depth for a ${roleTitle} (${difficulty}) interview.`;
    } else {
      feedback = `Very weak / incomplete answer (${overallScore}/100). Answer lacks the technical accuracy and detail expected—study the missing concepts and reference answer carefully.`;
    }

    return {
      isAttempted: true,
      isMeaningful: true,
      isRelevant: overallScore >= 20,
      score: overallScore,
      maxScore: 100,
      scores: {
        relevance: Math.max(0, Math.min(100, Math.round(conceptRatio * 75 + qRatio * 25))),
        technicalAccuracy: accuracyScore,
        completeness: depthScore,
        clarity: clarityScore,
        communicationStructure: clarityScore,
        overall: overallScore
      },
      feedback,
      strengths: matchedStrengths.slice(0, 3),
      missingConcepts: [...new Set(missingConcepts)].slice(0, 5),
      suggestedModelAnswer: null
    };
  }
}

const interviewResourceEngine = new InterviewResourceEngine();

module.exports = interviewResourceEngine;
