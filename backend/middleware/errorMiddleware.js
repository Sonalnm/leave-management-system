const { isProduction } = require('../config/env');
const ApiError = require('../utils/ApiError');

const notFoundHandler = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'An unexpected server error occurred.';
  let errors = err.errors || null;

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value provided for ${err.path}.`;
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'field';
    const readable =
      duplicateField === 'employeeId'
        ? 'Employee ID'
        : duplicateField.charAt(0).toUpperCase() + duplicateField.slice(1);
    message = `${readable} is already in use.`;
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const fieldErrors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = fieldErrors[0]?.message || 'Validation failed.';
    errors = fieldErrors;
  }

  // CORS origin rejection
  if (err.message && err.message.startsWith('CORS blocked')) {
    statusCode = 403;
  }

  if (statusCode >= 500 && !isProduction) {
    console.error('[Server Error]', err);
  } else if (statusCode >= 500) {
    console.error(`[Server Error] ${req.method} ${req.originalUrl} -> ${err.message}`);
  }

  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 && isProduction ? 'Internal server error.' : message,
    ...(errors ? { errors } : {}),
    ...(!isProduction && statusCode >= 500 ? { stack: err.stack } : {}),
  });
};

module.exports = { notFoundHandler, errorHandler };
