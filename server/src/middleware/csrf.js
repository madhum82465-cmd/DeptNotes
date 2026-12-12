const crypto = require('crypto');
const env = require('../config/env');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function signNonce(nonce) {
  return crypto.createHmac('sha256', env.csrfSecret).update(nonce).digest('hex');
}

function createCsrfToken() {
  const nonce = crypto.randomBytes(24).toString('hex');
  return `${nonce}.${signNonce(nonce)}`;
}

function isValidCsrfToken(token) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [nonce, sig] = parts;
  if (!nonce || !sig) return false;
  const expected = signNonce(nonce);
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

function issueCsrfCookie(res) {
  const token = createCsrfToken();
  res.cookie('XSRF-TOKEN', token, {
    httpOnly: false, // Readable by same-origin client JS to echo in X-CSRF-Token header
    secure: env.isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  });
  return token;
}

function verifyCsrf(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const cookieToken = req.cookies?.['XSRF-TOKEN'];
  const headerToken = req.get('X-CSRF-Token');

  if (!cookieToken || !headerToken || cookieToken !== headerToken || !isValidCsrfToken(cookieToken)) {
    return res.status(403).json({
      error: 'Invalid or missing CSRF token',
    });
  }

  return next();
}

module.exports = {
  issueCsrfCookie,
  verifyCsrf,
  isValidCsrfToken,
};
