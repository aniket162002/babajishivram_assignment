const { ZodError } = require('zod');
const multer = require('multer');

function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    const issues = err.issues.map((i) => ({
      field: i.path.join('.'),
      message: i.message,
    }));
    return res.status(400).json({
      success: false,
      code: 'VALIDATION_ERROR',
      message: issues[0]?.message || 'Validation failed.',
      errors: issues,
    });
  }

  if (err instanceof multer.MulterError) {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Each uploaded photo must be 5 MB or smaller.'
        : err.code === 'LIMIT_FILE_COUNT'
          ? 'You can upload up to 10 photos per event.'
          : err.message;
    return res.status(400).json({
      success: false,
      code: 'UPLOAD_ERROR',
      message: msg,
    });
  }

  if (err && err.code === 'P2002') {
    return res.status(409).json({
      success: false,
      code: 'DUPLICATE_RECORD',
      message: 'A record with this unique value already exists.',
    });
  }

  if (err && err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      code: 'NOT_FOUND',
      message: 'Requested record was not found.',
    });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  return res.status(statusCode).json({
    success: false,
    code: err.code || 'INTERNAL_ERROR',
    message: statusCode >= 500 ? 'An unexpected server error occurred.' : err.message,
  });
}

module.exports = { errorHandler };
