const mongoose = require('mongoose');
const JobApplication = require('../models/JobApplication');
const JobMatch = require('../models/JobMatch');
const MockInterview = require('../models/MockInterview');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const { successResponse } = require('../utils/responseHandler');

const getAnalyticsOverview = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id || req.user._id);

    // 1. Current Status Distribution
    const currentStatusCounts = await JobApplication.aggregate([
      { $match: { userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const currentStatusMap = {
      Saved: 0,
      Applied: 0,
      Assessment: 0,
      Interviewing: 0,
      Offered: 0,
      Rejected: 0,
      Withdrawn: 0
    };

    let totalApplications = 0;
    currentStatusCounts.forEach((s) => {
      currentStatusMap[s._id] = s.count;
      totalApplications += s.count;
    });

    // 2. Lifetime Application Lifecycle Aggregation Pipeline (Problem 7)
    // Tracks every application's complete status history and milestone reach
    const lifecycleStats = await JobApplication.aggregate([
      { $match: { userId } },
      {
        $project: {
          status: 1,
          company: 1,
          title: 1,
          applicationSource: 1,
          appliedDate: 1,
          createdAt: 1,
          statusHistory: { $ifNull: ['$statusHistory', []] },
          hasEverApplied: {
            $or: [
              { $in: ['$status', ['Applied', 'Assessment', 'Interviewing', 'Offered', 'Rejected', 'Withdrawn']] },
              { $in: ['Applied', '$statusHistory.status'] }
            ]
          },
          hasEverAssessed: {
            $or: [
              { $in: ['$status', ['Assessment', 'Interviewing', 'Offered']] },
              { $in: ['Assessment', '$statusHistory.status'] }
            ]
          },
          hasEverInterviewed: {
            $or: [
              { $in: ['$status', ['Interviewing', 'Offered']] },
              { $in: ['Interviewing', '$statusHistory.status'] }
            ]
          },
          hasEverOffered: {
            $or: [
              { $eq: ['$status', 'Offered'] },
              { $in: ['Offered', '$statusHistory.status'] }
            ]
          },
          hasEverRejected: {
            $or: [
              { $eq: ['$status', 'Rejected'] },
              { $in: ['Rejected', '$statusHistory.status'] }
            ]
          },
          hasEverWithdrawn: {
            $or: [
              { $eq: ['$status', 'Withdrawn'] },
              { $in: ['Withdrawn', '$statusHistory.status'] }
            ]
          }
        }
      },
      {
        $group: {
          _id: null,
          totalTracked: { $sum: 1 },
          everApplied: { $sum: { $cond: ['$hasEverApplied', 1, 0] } },
          everAssessed: { $sum: { $cond: ['$hasEverAssessed', 1, 0] } },
          everInterviewed: { $sum: { $cond: ['$hasEverInterviewed', 1, 0] } },
          everOffered: { $sum: { $cond: ['$hasEverOffered', 1, 0] } },
          everRejected: { $sum: { $cond: ['$hasEverRejected', 1, 0] } },
          everWithdrawn: { $sum: { $cond: ['$hasEverWithdrawn', 1, 0] } }
        }
      }
    ]);

    const summary = lifecycleStats[0] || {
      totalTracked: totalApplications,
      everApplied: 0,
      everAssessed: 0,
      everInterviewed: 0,
      everOffered: 0,
      everRejected: 0,
      everWithdrawn: 0
    };

    const totalTracked = summary.totalTracked;
    const everApplied = summary.everApplied;
    const everAssessed = summary.everAssessed;
    const everInterviewed = summary.everInterviewed;
    const everOffered = summary.everOffered;
    const everRejected = summary.everRejected;
    const everWithdrawn = summary.everWithdrawn;

    // Active applications in motion
    const activeApplications = currentStatusMap.Applied + currentStatusMap.Assessment + currentStatusMap.Interviewing;

    // Defined Lifetime Rates (Denominator: Total Applications Tracked)
    const interviewConversionRate = totalTracked > 0 ? parseFloat(((everInterviewed / totalTracked) * 100).toFixed(1)) : 0;
    const offerConversionRate = totalTracked > 0 ? parseFloat(((everOffered / totalTracked) * 100).toFixed(1)) : 0;
    const rejectionRate = totalTracked > 0 ? parseFloat(((everRejected / totalTracked) * 100).toFixed(1)) : 0;
    const withdrawalRate = totalTracked > 0 ? parseFloat(((everWithdrawn / totalTracked) * 100).toFixed(1)) : 0;

    // Stage-to-Stage Conversion Rates (Strict Denominators)
    const submittedToInterviewRate = everApplied > 0 ? parseFloat(((everInterviewed / everApplied) * 100).toFixed(1)) : 0;
    const assessmentToInterviewRate = everAssessed > 0 ? parseFloat(((everInterviewed / everAssessed) * 100).toFixed(1)) : 0;
    const interviewToOfferRate = everInterviewed > 0 ? parseFloat(((everOffered / everInterviewed) * 100).toFixed(1)) : 0;

    // Current Status Funnel
    const currentFunnelData = [
      { stage: 'Saved', count: currentStatusMap.Saved, fill: '#64748b' },
      { stage: 'Applied', count: currentStatusMap.Applied, fill: '#3b82f6' },
      { stage: 'Assessment', count: currentStatusMap.Assessment, fill: '#8b5cf6' },
      { stage: 'Interviewing', count: currentStatusMap.Interviewing, fill: '#f59e0b' },
      { stage: 'Offered', count: currentStatusMap.Offered, fill: '#10b981' }
    ];

    // Lifetime Milestone Reach Funnel (Retains all historical achievements)
    const lifetimeFunnelData = [
      { milestone: 'Created (Tracked)', count: totalTracked, fill: '#64748b' },
      { milestone: 'Submitted (Applied)', count: everApplied, fill: '#3b82f6' },
      { milestone: 'Reached Assessment', count: everAssessed, fill: '#8b5cf6' },
      { milestone: 'Reached Interview', count: everInterviewed, fill: '#f59e0b' },
      { milestone: 'Reached Offer', count: everOffered, fill: '#10b981' }
    ];

    // 3. Application Source Breakdown
    const sourceBreakdown = await JobApplication.aggregate([
      { $match: { userId } },
      { $group: { _id: '$applicationSource', count: { $sum: 1 } } },
      { $project: { source: '$_id', count: 1, _id: 0 } },
      { $sort: { count: -1 } }
    ]);

    // 4. Company-Wise Performance
    const companyStats = await JobApplication.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: '$company',
          total: { $sum: 1 },
          interviews: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $in: ['$status', ['Interviewing', 'Offered']] },
                    { $in: ['Interviewing', { $ifNull: ['$statusHistory.status', []] }] }
                  ]
                },
                1,
                0
              ]
            }
          },
          offers: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $eq: ['$status', 'Offered'] },
                    { $in: ['Offered', { $ifNull: ['$statusHistory.status', []] }] }
                  ]
                },
                1,
                0
              ]
            }
          }
        }
      },
      {
        $project: {
          company: '$_id',
          total: 1,
          interviews: 1,
          offers: 1,
          interviewRate: {
            $cond: [{ $gt: ['$total', 0] }, { $round: [{ $multiply: [{ $divide: ['$interviews', '$total'] }, 100] }, 1] }, 0]
          },
          _id: 0
        }
      },
      { $sort: { total: -1 } },
      { $limit: 10 }
    ]);

    // 5. Role-Wise Performance
    const roleStats = await JobApplication.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: '$title',
          total: { $sum: 1 },
          interviews: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $in: ['$status', ['Interviewing', 'Offered']] },
                    { $in: ['Interviewing', { $ifNull: ['$statusHistory.status', []] }] }
                  ]
                },
                1,
                0
              ]
            }
          },
          offers: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $eq: ['$status', 'Offered'] },
                    { $in: ['Offered', { $ifNull: ['$statusHistory.status', []] }] }
                  ]
                },
                1,
                0
              ]
            }
          }
        }
      },
      {
        $project: {
          role: '$_id',
          total: 1,
          interviews: 1,
          offers: 1,
          _id: 0
        }
      },
      { $sort: { total: -1 } },
      { $limit: 10 }
    ]);

    // 6. Monthly Application Trends
    const monthlyTrends = await JobApplication.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$appliedDate' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // 7. Frequently Missing Skills
    const missingSkills = await JobMatch.aggregate([
      { $match: { userId } },
      { $unwind: '$missingSkills' },
      { $group: { _id: '$missingSkills', count: { $sum: 1 } } },
      { $project: { skill: '$_id', count: 1, _id: 0 } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // 8. Dynamic Recommendations grounded in real user pipeline
    const recommendations = [];
    if (totalTracked === 0) {
      recommendations.push('Start by adding your target job applications to begin tracking your lifetime career metrics.');
    } else {
      if (interviewConversionRate < 15 && everApplied >= 5) {
        recommendations.push(
          `Your lifetime interview conversion is ${interviewConversionRate}% (${everInterviewed} of ${totalTracked} applications). Tailor your resume keywords for specific roles using the AI Resume Tailor to raise conversion.`
        );
      }
      if (everInterviewed > 0 && everOffered === 0 && everInterviewed >= 2) {
        recommendations.push(
          `You have reached ${everInterviewed} interview rounds without an offer yet. Practice targeted company-role questions in the Mock Interview module to strengthen technical and behavioral delivery.`
        );
      }
      if (rejectionRate > 50) {
        recommendations.push(
          `Rejection rate is currently ${rejectionRate}%. Consider reviewing your application sources; referrals and company websites often yield 2-3x higher interview rates than public boards.`
        );
      }
      if (missingSkills.length > 0) {
        recommendations.push(
          `Top recurring skill gap in your target jobs: "${missingSkills[0].skill}". Demonstrating project experience in this area will increase candidate compatibility.`
        );
      }
    }

    return successResponse(res, 200, 'Lifetime career analytics retrieved', {
      totalApplications: totalTracked,
      activeApplications,
      lifetimeMetrics: {
        totalTracked,
        everApplied,
        everAssessed,
        everInterviewed,
        everOffered,
        everRejected,
        everWithdrawn
      },
      conversionRates: {
        interviewRate: interviewConversionRate,
        offerRate: offerConversionRate,
        rejectionRate,
        withdrawalRate,
        submittedToInterviewRate,
        interviewToOfferRate,
        assessmentToInterviewRate
      },
      currentFunnelData,
      lifetimeFunnelData,
      sourceBreakdown,
      companyStats,
      roleStats,
      monthlyTrends,
      missingSkills,
      recommendations
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAnalyticsOverview
};
