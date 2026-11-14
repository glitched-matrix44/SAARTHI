const mongoose = require('mongoose');
const JobApplication = require('../models/JobApplication');
const JobMatch = require('../models/JobMatch');
const MockInterview = require('../models/MockInterview');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const { successResponse } = require('../utils/responseHandler');

const getAnalyticsOverview = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id || req.user._id);

    // Status counts for funnel
    const statusCounts = await JobApplication.aggregate([
      { $match: { userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const funnelMap = {
      Saved: 0,
      Applied: 0,
      Assessment: 0,
      Interviewing: 0,
      Offered: 0,
      Rejected: 0,
      Withdrawn: 0
    };

    let total = 0;
    statusCounts.forEach((s) => {
      funnelMap[s._id] = s.count;
      total += s.count;
    });

    const funnelData = [
      { stage: 'Saved', count: funnelMap.Saved, fill: '#64748b' },
      { stage: 'Applied', count: funnelMap.Applied, fill: '#3b82f6' },
      { stage: 'Assessment', count: funnelMap.Assessment, fill: '#8b5cf6' },
      { stage: 'Interviewing', count: funnelMap.Interviewing, fill: '#f59e0b' },
      { stage: 'Offered', count: funnelMap.Offered, fill: '#10b981' }
    ];

    // Conversion metrics
    const interviewCount = funnelMap.Interviewing + funnelMap.Offered;
    const appliedTotal = funnelMap.Applied + funnelMap.Assessment + funnelMap.Interviewing + funnelMap.Offered + funnelMap.Rejected;
    const interviewRate = appliedTotal > 0 ? ((interviewCount / appliedTotal) * 100).toFixed(1) : '0.0';
    const offerRate = interviewCount > 0 ? ((funnelMap.Offered / interviewCount) * 100).toFixed(1) : '0.0';

    // Source breakdown
    const sourceBreakdown = await JobApplication.aggregate([
      { $match: { userId } },
      { $group: { _id: '$applicationSource', count: { $sum: 1 } } },
      { $project: { source: '$_id', count: 1, _id: 0 } },
      { $sort: { count: -1 } }
    ]);

    // Top companies applied to
    const companyStats = await JobApplication.aggregate([
      { $match: { userId } },
      { $group: { _id: '$company', count: { $sum: 1 } } },
      { $project: { company: '$_id', count: 1, _id: 0 } },
      { $sort: { count: -1 } },
      { $limit: 8 }
    ]);

    // Frequently missing skills from Job Matches
    const matchSkills = await JobMatch.aggregate([
      { $match: { userId } },
      { $unwind: '$missingSkills' },
      { $group: { _id: '$missingSkills', count: { $sum: 1 } } },
      { $project: { skill: '$_id', count: 1, _id: 0 } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // Resume score progression
    const resumeHistory = await ResumeAnalysis.find({ userId })
      .select('overallScore atsScore createdAt')
      .sort({ createdAt: 1 })
      .limit(10);

    // Mock interview score history
    const interviewPerformance = await MockInterview.find({
      userId,
      status: 'completed'
    })
      .select('role difficulty finalReport.overallScore createdAt')
      .sort({ createdAt: 1 })
      .limit(10);

    // Dynamic Career Intelligence Recommendations
    const recommendations = [];
    if (total === 0) {
      recommendations.push('Start by adding your target job applications to begin tracking application velocity.');
    } else {
      if (parseFloat(interviewRate) < 15 && appliedTotal >= 5) {
        recommendations.push('Your interview conversion rate is below 15%. Consider utilizing the AI Resume Tailor to align keywords more closely with job descriptions.');
      }
      if (funnelMap.Offered === 0 && funnelMap.Interviewing > 2) {
        recommendations.push('You are securing interviews! Practice technical and behavioral questions using the AI Mock Interview system to convert interviews into offers.');
      }
      if (matchSkills.length > 0) {
        recommendations.push(`Top recurring skill gap in your target jobs: "${matchSkills[0].skill}". Adding a project featuring this skill will improve compatibility.`);
      }
    }

    return successResponse(res, 200, 'Career analytics retrieved', {
      totalApplications: total,
      conversionRates: {
        interviewRate: parseFloat(interviewRate),
        offerRate: parseFloat(offerRate)
      },
      funnelData,
      sourceBreakdown,
      companyStats,
      missingSkills: matchSkills,
      resumeProgression: resumeHistory,
      interviewPerformance,
      recommendations
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAnalyticsOverview
};
