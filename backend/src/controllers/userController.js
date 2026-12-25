const User = require('../models/User');
const JobApplication = require('../models/JobApplication');
const Resume = require('../models/Resume');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const JobMatch = require('../models/JobMatch');
const MockInterview = require('../models/MockInterview');
const EmailIntegration = require('../models/EmailIntegration');
const Notification = require('../models/Notification');
const { successResponse, errorResponse } = require('../utils/responseHandler');
const storageService = require('../services/storageService');

const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id || req.user._id);
    if (!user) return errorResponse(res, 404, 'User not found');
    return successResponse(res, 200, 'Profile retrieved', user);
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const {
      name,
      headline,
      targetRole,
      targetSalary,
      themePreference,
      emailNotifications,
      jobPreferences,
      aiPreferences,
      notificationPreferences
    } = req.body;
    const user = await User.findById(req.user.id || req.user._id);

    if (!user) return errorResponse(res, 404, 'User not found');

    if (name) user.name = name;
    if (headline !== undefined) user.headline = headline;
    if (targetRole !== undefined) user.targetRole = targetRole;
    if (targetSalary !== undefined) user.targetSalary = targetSalary;
    if (themePreference) user.themePreference = themePreference;
    if (emailNotifications !== undefined) user.emailNotifications = emailNotifications;

    if (jobPreferences && typeof jobPreferences === 'object') {
      user.jobPreferences = {
        ...(user.jobPreferences?.toObject ? user.jobPreferences.toObject() : (user.jobPreferences || {})),
        ...jobPreferences
      };
    }

    if (aiPreferences && typeof aiPreferences === 'object') {
      user.aiPreferences = {
        ...(user.aiPreferences?.toObject ? user.aiPreferences.toObject() : (user.aiPreferences || {})),
        ...aiPreferences
      };
    }

    if (notificationPreferences && typeof notificationPreferences === 'object') {
      user.notificationPreferences = {
        ...(user.notificationPreferences?.toObject ? user.notificationPreferences.toObject() : (user.notificationPreferences || {})),
        ...notificationPreferences
      };
    }

    await user.save();
    return successResponse(res, 200, 'Profile updated successfully', user);
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return errorResponse(res, 400, 'Current password and new password are required');
    }
    if (newPassword.length < 6) {
      return errorResponse(res, 400, 'New password must be at least 6 characters long');
    }

    const user = await User.findById(req.user.id || req.user._id).select('+password');
    if (!user || !(await user.comparePassword(currentPassword))) {
      return errorResponse(res, 401, 'Current password is incorrect');
    }

    user.password = newPassword;
    await user.save();
    return successResponse(res, 200, 'Password updated successfully');
  } catch (error) {
    next(error);
  }
};

const signOutAllDevices = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user.id || req.user._id, { refreshToken: null });
    return successResponse(res, 200, 'Signed out from all devices');
  } catch (error) {
    next(error);
  }
};

const exportCareerData = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    const [user, applications, resumes, analyses, matches, mockInterviews] = await Promise.all([
      User.findById(userId).lean().catch(() => null),
      JobApplication.find({ userId }).lean().catch(() => []),
      Resume.find({ userId }).select('-rawText').lean().catch(() => []),
      ResumeAnalysis.find({ userId }).lean().catch(() => []),
      JobMatch.find({ userId }).lean().catch(() => []),
      MockInterview.find({ userId }).lean().catch(() => [])
    ]);

    const payload = {
      exportedAt: new Date().toISOString(),
      profile: user ? {
        name: user.name,
        email: user.email,
        headline: user.headline,
        targetRole: user.targetRole,
        targetSalary: user.targetSalary,
        jobPreferences: user.jobPreferences,
        aiPreferences: user.aiPreferences
      } : null,
      applications,
      resumes,
      resumeAnalyses: analyses,
      jobMatches: matches,
      mockInterviews
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="saarthi-career-data-${new Date().toISOString().slice(0, 10)}.json"`);
    return res.status(200).send(JSON.stringify(payload, null, 2));
  } catch (error) {
    next(error);
  }
};

const clearScanHistory = async (req, res, next) => {
  try {
    const userId = req.user.id || req.user._id;
    await Promise.all([
      EmailIntegration.findOneAndUpdate({ userId }, { $set: { detectedEmails: [] } }),
      Notification.deleteMany({ userId, type: 'email_detected' })
    ]);
    return successResponse(res, 200, 'Gmail scan history cleared');
  } catch (error) {
    next(error);
  }
};

const uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return errorResponse(res, 400, 'Avatar image file is required');
    }

    const saved = await storageService.saveFile(req.file, 'avatars');
    const user = await User.findByIdAndUpdate(
      req.user.id || req.user._id,
      { avatar: saved.url },
      { new: true }
    );

    return successResponse(res, 200, 'Avatar uploaded successfully', { avatar: user.avatar });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  signOutAllDevices,
  exportCareerData,
  clearScanHistory,
  uploadAvatar
};
