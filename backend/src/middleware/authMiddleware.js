const mongoose = require('mongoose');
const { verifyAccessToken } = require('../utils/tokenUtils');
const { errorResponse } = require('../utils/responseHandler');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return errorResponse(res, 401, 'Unauthorized: No authorization token provided');
  }

  try {
    const decoded = verifyAccessToken(token);
    // Attach decoded token data
    req.user = { id: decoded.id, role: decoded.role };

    // Only query DB if mongoose is connected, avoid query buffer timeout
    if (mongoose.connection.readyState === 1) {
      try {
        const user = await User.findById(decoded.id).select('-password');
        if (user) {
          req.user = user;
        }
      } catch (dbErr) {
        // Fallback to decoded token payload
      }
    }

    next();
  } catch (err) {
    return errorResponse(res, 401, 'Unauthorized: Invalid or expired token');
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return errorResponse(res, 403, 'Forbidden: Insufficient privileges');
    }
    next();
  };
};

module.exports = { protect, authorize };
