const logger = require('../utils/logger');
const { errorResponse } = require('../utils/responseHandler');

const notFound = (req, res, next) => {
  const error = new Error(`Resource Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

const errorHandler = (err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  logger.error(`${err.message} - [${req.method}] ${req.originalUrl}`, err.stack);

  let message = err.message || 'An unexpected error occurred';
  let errors = null;

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    message = 'Validation Error';
    errors = Object.values(err.errors).map(val => val.message);
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    message = 'Duplicate field value entered';
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    message = 'Invalid authentication token';
  }
  if (err.name === 'TokenExpiredError') {
    message = 'Authentication token expired';
  }

  return errorResponse(res, statusCode, message, errors);
};

module.exports = { notFound, errorHandler };
