const PASSWORD_KEYS = new Set(['password', 'currentPassword', 'newPassword', 'confirmPassword']);

function cleanText(value) {
  // Remove null bytes, control chars (keep newline/tab), and strip HTML tag brackets/script patterns
  return value
    .replace(/\0/g, '')
    .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/<\s*\/?\s*script[^>]*>/gi, '')
    .replace(/[<>]/g, '');
}

function sanitizeValue(value, key = '', depth = 0) {
  if (depth > 8 || value === null || value === undefined) {
    return value;
  }

  if (typeof value === 'string') {
    if (PASSWORD_KEYS.has(key)) {
      return value;
    }
    return cleanText(value);
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item, key, depth + 1));
  }

  if (typeof value === 'object') {
    const sanitized = {};
    for (const [k, v] of Object.entries(value)) {
      // Prevent MongoDB operator injection ($gt, $ne, dotted paths, prototype pollution)
      if (k.startsWith('$') || k.includes('.') || k === '__proto__' || k === 'constructor' || k === 'prototype') {
        continue;
      }
      sanitized[k] = sanitizeValue(v, k, depth + 1);
    }
    return sanitized;
  }

  return value;
}

function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeValue(req.params);
  }
  next();
}

module.exports = { sanitizeRequest, sanitizeValue, cleanText };
