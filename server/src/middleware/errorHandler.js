const env = require('../config/env');

function notFoundHandler(_req, res) {
  res.status(404).json({ error: 'Resource not found' });
}

function errorHandler(err, _req, res, _next) {
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File exceeds the 20 MB maximum size limit' });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid identifier format' });
  }

  if (err?.code === 11000) {
    return res.status(409).json({ error: 'Duplicate record already exists' });
  }

  const status = err.statusCode || err.status || 500;
  const message =
    status < 500 && err.message
      ? err.message
      : 'An unexpected server error occurred';

  if (status >= 500 && !env.isTest) {
    console.error('Unhandled server error:', err.message);
  }

  return res.status(status).json({ error: message });
}

module.exports = { notFoundHandler, errorHandler };
