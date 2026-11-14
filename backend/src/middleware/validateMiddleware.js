const { validationResult } = require('express-validator');
const { errorResponse } = require('../utils/responseHandler');

const validate = (validations) => {
  return async (req, res, next) => {
    await Promise.all(validations.map((validation) => validation.run(req)));

    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    const extractedErrors = errors.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg
    }));

    return errorResponse(res, 400, 'Input validation failed', extractedErrors);
  };
};

module.exports = { validate };
