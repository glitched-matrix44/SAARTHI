const mongoose = require('mongoose');
const JobApplication = require('../models/JobApplication');
const CalendarEvent = require('../models/CalendarEvent');
const Reminder = require('../models/Reminder');
const UserActivity = require('../models/UserActivity');
const { successResponse } = require('../utils/responseHandler');

const getDashboardStats = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id || req.user._id);

    // Aggregate counts by status
    const statusCounts = await JobApplication.aggregate([
      { $match: { userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const counts = {
      total: 0,
      saved: 0,
      applied: 0,
      assessment: 0,
      interviewing: 0,
      offered: 0,
      rejected: 0,
      withdrawn: 0
    };

    statusCounts.forEach((item) => {
      counts.total += item.count;
      const key = item._id.toLowerCase();
      if (counts[key] !== undefined) {
        counts[key] = item.count;
      }
    });

    // Conversion calculations
    // Interview conversion rate = (Interviews + Offers) / (Applied + Assessments + Interviews + Offers + Rejected) * 100
    const nonSavedTotal = counts.applied + counts.assessment + counts.interviewing + counts.offered + counts.rejected;
    const interviewCount = counts.interviewing + counts.offered;
    const interviewConversionRate = nonSavedTotal > 0 ? ((interviewCount / nonSavedTotal) * 100).toFixed(1) : 0;
    const offerConversionRate = interviewCount > 0 ? ((counts.offered / interviewCount) * 100).toFixed(1) : 0;

    // Upcoming interviews
    const upcomingInterviews = await CalendarEvent.find({
      userId,
      startTime: { $gte: new Date() }
    })
      .populate('jobId', 'company title location')
      .sort({ startTime: 1 })
      .limit(5);

    // Pending follow-ups / reminders
    const pendingFollowUps = await Reminder.find({
      userId,
      isCompleted: false
    })
      .populate('jobId', 'company title')
      .sort({ dueDate: 1 })
      .limit(5);

    // Recent activity
    const recentActivities = await UserActivity.find({ userId })
      .sort({ createdAt: -1 })
      .limit(10);

    return successResponse(res, 200, 'Dashboard statistics retrieved', {
      counts,
      conversionRates: {
        interviewRate: parseFloat(interviewConversionRate),
        offerRate: parseFloat(offerConversionRate)
      },
      upcomingInterviews,
      pendingFollowUps,
      recentActivities
    });
  } catch (error) {
    next(error);
  }
};

const getDashboardTrends = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id || req.user._id);

    // Last 7 days weekly trends
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const weeklyTrends = await JobApplication.aggregate([
      {
        $match: {
          userId,
          appliedDate: { $gte: sevenDaysAgo }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$appliedDate' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Monthly trends over last 6 months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyTrends = await JobApplication.aggregate([
      {
        $match: {
          userId,
          appliedDate: { $gte: sixMonthsAgo }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$appliedDate' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    return successResponse(res, 200, 'Trends retrieved', {
      weeklyTrends,
      monthlyTrends
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getDashboardTrends
};
