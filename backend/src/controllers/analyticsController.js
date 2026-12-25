const mongoose = require('mongoose');
const JobApplication = require('../models/JobApplication');
const JobMatch = require('../models/JobMatch');
const MockInterview = require('../models/MockInterview');
const Resume = require('../models/Resume');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const AnalyticsSnapshot = require('../models/AnalyticsSnapshot');
const { successResponse, errorResponse } = require('../utils/responseHandler');
const {
  normalizeSkillName,
  getSkillCategory,
  getLearningResource
} = require('../utils/skillNormalizer');

function safePct(numerator, denominator) {
  if (!denominator || denominator <= 0) return 0;
  return parseFloat(((numerator / denominator) * 100).toFixed(1));
}

function buildWorkText(resume) {
  if (!resume?.parsedData) return '';
  const chunks = [];
  for (const exp of (resume.parsedData.experience || [])) {
    if (Array.isArray(exp.description)) chunks.push(...exp.description);
    else if (typeof exp.description === 'string') chunks.push(exp.description);
  }
  for (const proj of (resume.parsedData.projects || [])) {
    if (Array.isArray(proj.bullets)) chunks.push(...proj.bullets);
    if (typeof proj.description === 'string') chunks.push(proj.description);
  }
  return chunks.join(' ').toLowerCase();
}

const getAnalyticsOverview = async (req, res, next) => {
  try {
    const rawUserId = req.user?.id || req.user?._id;
    if (!rawUserId || !mongoose.Types.ObjectId.isValid(rawUserId)) {
      return errorResponse(res, 401, 'Valid authenticated user required');
    }
    const userId = new mongoose.Types.ObjectId(rawUserId);

    // 1. Real MongoDB $facet Aggregation for Status Distribution & Monthly Trends
    const [appAgg, applications, matches, resumes, analyses, mockInterviews, priorSnapshots] = await Promise.all([
      JobApplication.aggregate([
        { $match: { userId } },
        {
          $facet: {
            statusCounts: [
              { $group: { _id: '$status', count: { $sum: 1 } } }
            ],
            monthlySubmissions: [
              {
                $project: {
                  month: {
                    $dateToString: {
                      format: '%Y-%m',
                      date: { $ifNull: ['$appliedDate', '$createdAt'] }
                    }
                  },
                  status: 1
                }
              },
              {
                $group: {
                  _id: '$month',
                  applications: { $sum: 1 },
                  interviews: {
                    $sum: {
                      $cond: [{ $in: ['$status', ['Interviewing', 'Offered']] }, 1, 0]
                    }
                  },
                  offers: {
                    $sum: {
                      $cond: [{ $eq: ['$status', 'Offered'] }, 1, 0]
                    }
                  }
                }
              },
              { $sort: { _id: 1 } }
            ]
          }
        }
      ]).catch(() => [{ statusCounts: [], monthlySubmissions: [] }]),
      JobApplication.find({ userId }).lean().catch(() => []),
      JobMatch.find({ userId }).sort({ createdAt: -1 }).lean().catch(() => []),
      Resume.find({ userId }).sort({ isPrimary: -1, createdAt: -1 }).lean().catch(() => []),
      ResumeAnalysis.find({ userId }).sort({ createdAt: -1 }).lean().catch(() => []),
      MockInterview.find({ userId }).sort({ createdAt: -1 }).lean().catch(() => []),
      AnalyticsSnapshot.find({ userId }).sort({ dateKey: 1 }).lean().catch(() => [])
    ]);

    // ─── Section 3: Current Application Distribution ──────────────────────────
    const currentStatusMap = {
      Saved: 0,
      Applied: 0,
      Assessment: 0,
      Interviewing: 0,
      Offered: 0,
      Rejected: 0,
      Withdrawn: 0
    };
    const facetResult = Array.isArray(appAgg) && appAgg[0] ? appAgg[0] : {};
    for (const row of (facetResult.statusCounts || [])) {
      if (row && currentStatusMap[row._id] !== undefined) {
        currentStatusMap[row._id] = row.count;
      }
    }

    const currentDistribution = [
      { stage: 'Saved', count: currentStatusMap.Saved, fill: '#64748b' },
      { stage: 'Applied', count: currentStatusMap.Applied, fill: '#3b82f6' },
      { stage: 'Assessment', count: currentStatusMap.Assessment, fill: '#8b5cf6' },
      { stage: 'Interviewing', count: currentStatusMap.Interviewing, fill: '#f59e0b' },
      { stage: 'Offered', count: currentStatusMap.Offered, fill: '#10b981' },
      { stage: 'Rejected', count: currentStatusMap.Rejected, fill: '#ef4444' }
    ];

    // ─── Section 2: Application Funnel & Lifetime Stage History ───────────────
    let everApplied = 0;
    let everAssessed = 0;
    let everInterviewed = 0;
    let everOffered = 0;
    let everRejected = 0;

    const stageDurations = { Saved: [], Applied: [], Assessment: [], Interviewing: [] };

    for (const app of applications) {
      const history = Array.isArray(app.statusHistory) ? app.statusHistory : [];
      const visited = new Set(history.map((h) => h?.status).filter(Boolean));
      visited.add(app.status);

      if (['Applied', 'Assessment', 'Interviewing', 'Offered', 'Rejected', 'Withdrawn'].some((s) => visited.has(s))) {
        everApplied += 1;
      }
      if (['Assessment', 'Interviewing', 'Offered'].some((s) => visited.has(s))) {
        everAssessed += 1;
      }
      if (['Interviewing', 'Offered'].some((s) => visited.has(s))) {
        everInterviewed += 1;
      }
      if (visited.has('Offered')) everOffered += 1;
      if (visited.has('Rejected')) everRejected += 1;

      const sortedHist = history
        .filter((h) => h && h.status && h.changedAt)
        .sort((a, b) => new Date(a.changedAt) - new Date(b.changedAt));

      for (let i = 0; i < sortedHist.length - 1; i++) {
        const st = sortedHist[i].status;
        if (stageDurations[st]) {
          const days = Math.max(0, (new Date(sortedHist[i + 1].changedAt) - new Date(sortedHist[i].changedAt)) / 86400000);
          if (Number.isFinite(days)) stageDurations[st].push(days);
        }
      }
    }

    const totalTracked = applications.length;
    const activeCount = currentStatusMap.Saved + currentStatusMap.Applied + currentStatusMap.Assessment + currentStatusMap.Interviewing;
    const closedCount = currentStatusMap.Offered + currentStatusMap.Rejected + currentStatusMap.Withdrawn;

    const avgDays = (arr) => (arr.length > 0 ? parseFloat((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1)) : null);

    const funnelStages = [
      { stage: 'Saved', count: totalTracked, avgDays: avgDays(stageDurations.Saved) },
      { stage: 'Applied', count: everApplied, avgDays: avgDays(stageDurations.Applied) },
      { stage: 'Assessment', count: everAssessed, avgDays: avgDays(stageDurations.Assessment) },
      { stage: 'Interviewing', count: everInterviewed, avgDays: avgDays(stageDurations.Interviewing) },
      { stage: 'Offered', count: everOffered, avgDays: null }
    ].map((s, idx, arr) => {
      if (idx === 0) return { ...s, conversionFromPrev: totalTracked > 0 ? 100 : 0, dropOffPct: 0 };
      const prev = arr[idx - 1].count;
      const conv = prev > 0 ? safePct(s.count, prev) : 0;
      const drop = prev > 0 ? parseFloat(Math.max(0, 100 - conv).toFixed(1)) : 0;
      return { ...s, conversionFromPrev: conv, dropOffPct: drop };
    });

    const stageConversions = {
      appliedToAssessment: safePct(everAssessed, everApplied),
      assessmentToInterview: safePct(everInterviewed, everAssessed),
      interviewToOffer: safePct(everOffered, everInterviewed)
    };

    let highestDropOffStage = null;
    for (let i = 1; i < funnelStages.length; i++) {
      if (funnelStages[i - 1].count > 0) {
        if (!highestDropOffStage || funnelStages[i].dropOffPct > highestDropOffStage.dropOffPct) {
          highestDropOffStage = {
            from: funnelStages[i - 1].stage,
            to: funnelStages[i].stage,
            dropOffPct: funnelStages[i].dropOffPct
          };
        }
      }
    }

    // ─── Section 4: Monthly Application Trends ────────────────────────────────
    const monthlyTrends = (facetResult.monthlySubmissions || []).map((m) => ({
      month: m._id,
      applications: m.applications || 0,
      interviews: m.interviews || 0,
      offers: m.offers || 0
    }));

    // Month-over-month delta on interview rate (strictly when >= 2 months exist)
    let interviewRateDelta = null;
    if (monthlyTrends.length >= 2) {
      const curr = monthlyTrends[monthlyTrends.length - 1];
      const prev = monthlyTrends[monthlyTrends.length - 2];
      const currRate = safePct(curr.interviews, curr.applications);
      const prevRate = safePct(prev.interviews, prev.applications);
      interviewRateDelta = parseFloat((currRate - prevRate).toFixed(1));
    }

    // ─── Job Match & Resume Scores ────────────────────────────────────────────
    const activeResume = resumes.find((r) => r.isPrimary) || resumes[0] || null;
    const latestAnalysisByResume = new Map();
    for (const a of analyses) {
      const rid = String(a.resumeId);
      if (!latestAnalysisByResume.has(rid)) latestAnalysisByResume.set(rid, a);
    }
    const activeAnalysis = activeResume ? latestAnalysisByResume.get(String(activeResume._id)) : analyses[0] || null;

    const matchScores = matches
      .map((m) => m.overallMatchScore)
      .filter((s) => typeof s === 'number');
    const avgMatchScore = matchScores.length > 0
      ? Math.round(matchScores.reduce((a, b) => a + b, 0) / matchScores.length)
      : null;
    const latestMatchScore = matchScores.length > 0 ? matchScores[0] : null;

    // ─── Mock Interview Performance ───────────────────────────────────────────
    const completedMocks = mockInterviews.filter((mi) => mi.status === 'completed');
    const mockScores = completedMocks
      .map((mi) => mi.finalReport?.overallScore)
      .filter((n) => typeof n === 'number');
    const avgMockScore = mockScores.length > 0
      ? Math.round(mockScores.reduce((a, b) => a + b, 0) / mockScores.length)
      : null;

    const mockCatBuckets = new Map();
    for (const mi of mockInterviews) {
      for (const t of (mi.transcript || [])) {
        if (t.isAttempted && typeof t.scores?.overall === 'number') {
          const cat = t.category || 'Technical';
          if (!mockCatBuckets.has(cat)) mockCatBuckets.set(cat, []);
          mockCatBuckets.get(cat).push(t.scores.overall);
        }
      }
    }
    const mockCategoryAverages = [...mockCatBuckets.entries()].map(([category, scores]) => ({
      category,
      averageScore: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
      attempts: scores.length
    }));
    const weakestMockCategory = [...mockCategoryAverages].sort((a, b) => a.averageScore - b.averageScore)[0] || null;

    // ─── Section 8: Career Readiness Score + Persistent Time-Series Snapshot ──
    const resumeStrength = activeAnalysis?.overallScore ?? 0;
    const jobCompatibility = avgMatchScore ?? 0;
    const interviewPerformance = avgMockScore ?? 0;
    const hasProjects = (activeResume?.parsedData?.projects || []).length > 0;
    const pipelineDepth = Math.min(
      100,
      Math.min(50, everApplied * 10) + (hasProjects ? 30 : 0) + (everInterviewed > 0 ? 20 : 0)
    );

    const overallReadiness = Math.round(
      resumeStrength * 0.35 +
      jobCompatibility * 0.30 +
      interviewPerformance * 0.20 +
      pipelineDepth * 0.15
    );

    // Record daily AnalyticsSnapshot cleanly (no duplicates per UTC day)
    const todayKey = new Date().toISOString().slice(0, 10);
    let readinessHistory = priorSnapshots.map((s) => ({
      dateKey: s.dateKey,
      overallReadiness: s.overallReadiness,
      resumeStrength: s.resumeStrength,
      jobCompatibility: s.jobCompatibility,
      interviewPerformance: s.interviewPerformance
    }));

    if (totalTracked > 0 || activeAnalysis || matches.length > 0 || completedMocks.length > 0) {
      if (mongoose.connection.readyState === 1) {
        await AnalyticsSnapshot.findOneAndUpdate(
          { userId, dateKey: todayKey },
          {
            userId,
            dateKey: todayKey,
            overallReadiness,
            resumeStrength,
            jobCompatibility,
            interviewPerformance,
            totalTracked
          },
          { upsert: true, new: true }
        ).catch(() => {});
      }

      const existingTodayIdx = readinessHistory.findIndex((s) => s.dateKey === todayKey);
      const todaySnap = {
        dateKey: todayKey,
        overallReadiness,
        resumeStrength,
        jobCompatibility,
        interviewPerformance
      };
      if (existingTodayIdx >= 0) readinessHistory[existingTodayIdx] = todaySnap;
      else readinessHistory.push(todaySnap);
    }

    const priorSnap = readinessHistory.length >= 2 ? readinessHistory[readinessHistory.length - 2] : null;
    const readinessDelta = priorSnap ? overallReadiness - priorSnap.overallReadiness : null;

    // ─── Section 6: Canonical Skill Normalization & Categorized Grouping ──────
    const workProofText = buildWorkText(activeResume);
    const matchedFreq = new Map();
    const missingFreq = new Map();

    for (const m of matches) {
      const seenMatched = new Set();
      for (const raw of (m.matchedSkills || [])) {
        const canonical = normalizeSkillName(raw);
        if (!canonical || seenMatched.has(canonical)) continue;
        seenMatched.add(canonical);
        matchedFreq.set(canonical, (matchedFreq.get(canonical) || 0) + 1);
      }

      const seenMissing = new Set();
      for (const raw of (m.missingSkills || [])) {
        const canonical = normalizeSkillName(raw);
        if (!canonical || seenMissing.has(canonical)) continue;
        seenMissing.add(canonical);
        missingFreq.set(canonical, (missingFreq.get(canonical) || 0) + 1);
      }
    }

    // Deduplicate: strictly exclude any skill verified on the active Primary resume OR already in matchedFreq
    const activeResumeCanonical = new Set(
      (activeResume?.parsedData?.skills?.technical || []).map((s) => normalizeSkillName(s)).filter(Boolean)
    );
    const strongSkillSet = new Set(matchedFreq.keys());

    const strongMatches = [...matchedFreq.entries()]
      .map(([skill, count]) => ({
        skill,
        category: getSkillCategory(skill),
        count,
        demandPct: matches.length > 0 ? Math.round((count / matches.length) * 100) : 0,
        evidence: workProofText.includes(skill.toLowerCase()) ? 'Proven in Experience/Projects' : 'Skills list'
      }))
      .sort((a, b) => b.count - a.count);

    const missingHighDemandSkills = [...missingFreq.entries()]
      .filter(([skill]) => !activeResumeCanonical.has(skill) && !strongSkillSet.has(skill))
      .map(([skill, count]) => ({
        skill,
        category: getSkillCategory(skill),
        count,
        totalJDs: matches.length,
        demandPct: matches.length > 0 ? Math.round((count / matches.length) * 100) : 0,
        resource: getLearningResource(skill)
      }))
      .sort((a, b) => b.count - a.count);

    const groupedStrongMatches = {};
    for (const item of strongMatches) {
      if (!groupedStrongMatches[item.category]) groupedStrongMatches[item.category] = [];
      groupedStrongMatches[item.category].push(item);
    }

    const groupedMissingSkills = {};
    for (const item of missingHighDemandSkills) {
      if (!groupedMissingSkills[item.category]) groupedMissingSkills[item.category] = [];
      groupedMissingSkills[item.category].push(item);
    }

    // ─── Section 7: Priority Upskilling Queue (Top 5) ─────────────────────────
    const priorityUpskillingQueue = missingHighDemandSkills.slice(0, 5).map((item, idx) => ({
      rank: idx + 1,
      skill: item.skill,
      category: item.category,
      demandPct: item.demandPct,
      count: item.count,
      totalJDs: item.totalJDs,
      resource: item.resource,
      rationale: `Requested in ${item.count} of ${item.totalJDs} analyzed target job descriptions (${item.demandPct}% demand).`
    }));

    if (weakestMockCategory && weakestMockCategory.averageScore < 65 && priorityUpskillingQueue.length < 5) {
      priorityUpskillingQueue.push({
        rank: priorityUpskillingQueue.length + 1,
        skill: `${weakestMockCategory.category} Interview Prep`,
        category: 'Interview Readiness',
        demandPct: null,
        count: weakestMockCategory.attempts,
        totalJDs: matches.length,
        resource: { title: 'Open SAARTHI Interview Prep', url: '/interviews/prep' },
        rationale: `Weakest Mock Interview category at ${weakestMockCategory.averageScore}/100 across ${weakestMockCategory.attempts} attempt(s).`
      });
    }

    // ─── Section 5: Application Performance Insights ──────────────────────────
    const interviewConversionRate = safePct(everInterviewed, everApplied);
    const rejectionRate = safePct(everRejected, everApplied);

    const observations = [];
    if (everApplied === 0) {
      observations.push({
        type: 'insufficient',
        title: 'Insufficient Application Data',
        text: 'Log and submit applications in Job Tracker to unlock interview conversion and rejection-rate diagnostics.'
      });
    } else {
      observations.push({
        type: 'pipeline',
        title: 'Conversion & Pipeline Observation',
        text: interviewConversionRate >= 25
          ? `Strong interview conversion rate of ${interviewConversionRate}% (${everInterviewed} of ${everApplied} submitted applications reached interviews or offers).`
          : `Interview conversion is currently ${interviewConversionRate}% (${everInterviewed} of ${everApplied} submitted applications). Rejection rate stands at ${rejectionRate}% (${everRejected} rejected).`
      });
    }

    if (avgMockScore === null && !activeAnalysis) {
      observations.push({
        type: 'insufficient',
        title: 'Technical Readiness Pending',
        text: 'Upload a resume and complete a Mock Interview to generate technical readiness diagnostics.'
      });
    } else {
      const parts = [];
      if (activeAnalysis) parts.push(`Resume Quality is ${activeAnalysis.overallScore}/100`);
      if (avgMockScore !== null) parts.push(`Mock Interview average is ${avgMockScore}/100`);
      observations.push({
        type: 'readiness',
        title: 'Technical Readiness Observation',
        text: `${parts.join(' and ')}.${avgMockScore !== null && avgMockScore < 60 ? ' Room for significant improvement before live technical rounds.' : ''}`
      });
    }

    if (priorityUpskillingQueue.length > 0) {
      const topSkills = priorityUpskillingQueue.slice(0, 3).map((p) => p.skill).join(', ');
      observations.push({
        type: 'action',
        title: 'Recommended Next Action',
        text: `Prioritize ${topSkills} based on your target job requirements${weakestMockCategory && weakestMockCategory.averageScore < 65 ? ` and Mock Interview weak area (${weakestMockCategory.category}: ${weakestMockCategory.averageScore}/100)` : ''}.`
      });
    }

    return successResponse(res, 200, 'Career Intelligence analytics retrieved', {
      kpis: {
        totalTracked,
        activeCount,
        closedCount,
        everApplied,
        interviewRate: interviewConversionRate,
        interviewRateDelta,
        avgMatchScore,
        latestMatchScore,
        matchesAnalyzed: matches.length,
        overallReadiness,
        readinessDelta
      },
      funnelStages,
      stageConversions,
      highestDropOffStage,
      currentDistribution,
      monthlyTrends,
      performanceInsights: {
        interviewConversionRate,
        rejectionRate,
        totalSubmitted: everApplied,
        totalRejected: everRejected,
        totalInterviewed: everInterviewed,
        observations
      },
      skills: {
        strongMatches,
        missingHighDemandSkills,
        groupedStrongMatches,
        groupedMissingSkills
      },
      priorityUpskillingQueue,
      readiness: {
        overallReadiness,
        resumeStrength,
        jobCompatibility,
        interviewPerformance,
        pipelineDepth,
        hasResume: Boolean(activeAnalysis),
        hasMatches: matches.length > 0,
        hasMocks: completedMocks.length > 0,
        history: readinessHistory
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAnalyticsOverview
};
