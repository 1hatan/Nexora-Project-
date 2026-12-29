const env = require('../config/env');
const { sendError } = require('../utils/response');

function notFoundHandler(req, res) {
  return sendError(res, { status: 404, message: `Endpoint not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (!env.isProd) {
    console.error('[NEXORA API Error]', err.message);
  }

  if (err.isOperational) {
    return sendError(res, {
      status: err.statusCode,
      message: err.message,
      errors: err.fieldErrors || undefined
    });
  }

  // Handle common MySQL errors with user-friendly messages
  if (err.code === 'ER_DUP_ENTRY') {
    return sendError(res, {
      status: 409,
      message: 'A record with this unique value already exists.'
    });
  }

  if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED') {
    return sendError(res, {
      status: 409,
      message: 'This record has linked items and cannot be deleted. Please archive it instead.'
    });
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_NO_REFERENCED_ROW') {
    return sendError(res, {
      status: 400,
      message: 'One of the selected related records does not exist.'
    });
  }

  if (err.code === 'ECONNREFUSED' || err.code === 'ER_ACCESS_DENIED_ERROR' || err.code === 'ER_BAD_DB_ERROR') {
    return sendError(res, {
      status: 503,
      message: 'Database service is currently unavailable. Please verify MySQL configuration.'
    });
  }

  return sendError(res, {
    status: 500,
    message: 'An unexpected server error occurred. Please try again.'
  });
}

module.exports = { notFoundHandler, errorHandler };
