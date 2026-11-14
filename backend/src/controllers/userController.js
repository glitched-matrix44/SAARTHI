const User = require('../models/User');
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
    const { name, headline, targetRole, targetSalary, themePreference, emailNotifications } = req.body;
    const user = await User.findById(req.user.id || req.user._id);

    if (!user) return errorResponse(res, 404, 'User not found');

    if (name) user.name = name;
    if (headline !== undefined) user.headline = headline;
    if (targetRole !== undefined) user.targetRole = targetRole;
    if (targetSalary !== undefined) user.targetSalary = targetSalary;
    if (themePreference) user.themePreference = themePreference;
    if (emailNotifications !== undefined) user.emailNotifications = emailNotifications;

    await user.save();
    return successResponse(res, 200, 'Profile updated successfully', user);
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
  uploadAvatar
};
