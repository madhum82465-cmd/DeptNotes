const bcrypt = require('bcrypt');
const User = require('../models/User');
const Department = require('../models/Department');
const { issueCsrfCookie } = require('../middleware/csrf');
const {
  issueSessionTokens,
  rotateRefreshToken,
  revokeSession,
  revokeAllUserSessions,
  clearAuthCookies,
} = require('../services/tokenService');
const { logAudit } = require('../services/auditService');

const BCRYPT_COST = 12;
const MAX_FAILED_LOGINS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

async function getCsrfToken(_req, res) {
  const csrfToken = issueCsrfCookie(res);
  res.json({ csrfToken });
}

async function register(req, res, next) {
  try {
    const { name, email, password, role, departmentId } = req.body;

    const department = await Department.findOne({ _id: departmentId, isActive: true });
    if (!department) {
      return res.status(400).json({ error: 'Selected department does not exist or is inactive' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

    const user = await User.create({
      name,
      email,
      passwordHash,
      role,
      department: department._id,
      status: 'pending',
    });

    await logAudit({
      action: 'register',
      actor: user._id,
      targetType: 'User',
      targetId: user._id,
      department: department._id,
      req,
      metadata: { role },
    });

    return res.status(201).json({
      message: 'Registration submitted. Your account is pending administrator approval.',
      user: {
        id: user._id,
        name: user.name,
        role: user.role,
        status: user.status,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email })
      .select('+passwordHash')
      .populate('department', 'code name accentColor isActive');

    if (!user || user.isDeleted) {
      await logAudit({
        action: 'login_failed',
        targetType: 'User',
        req,
        metadata: { reason: 'unknown_account' },
      });
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (user.isLocked()) {
      await logAudit({
        action: 'login_locked',
        actor: user._id,
        targetType: 'User',
        targetId: user._id,
        department: user.department?._id || user.department,
        req,
      });
      return res.status(423).json({
        error: 'Account temporarily locked due to repeated failed login attempts. Try again later.',
      });
    }

    const passwordValid = await bcrypt.compare(password, user.passwordHash);
    if (!passwordValid) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= MAX_FAILED_LOGINS) {
        user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
        await logAudit({
          action: 'login_locked',
          actor: user._id,
          targetType: 'User',
          targetId: user._id,
          department: user.department?._id || user.department,
          req,
        });
      } else {
        await logAudit({
          action: 'login_failed',
          actor: user._id,
          targetType: 'User',
          targetId: user._id,
          department: user.department?._id || user.department,
          req,
          metadata: { attempts: user.failedLoginAttempts },
        });
      }
      await user.save();
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (user.status === 'pending') {
      return res.status(403).json({ error: 'Your account is pending admin approval' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'Your account has been suspended' });
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    await issueSessionTokens(user, req, res);
    issueCsrfCookie(res);

    await logAudit({
      action: 'login',
      actor: user._id,
      targetType: 'User',
      targetId: user._id,
      department: user.department?._id || user.department,
      req,
    });

    return res.json({ user: user.toSelfProfile() });
  } catch (err) {
    return next(err);
  }
}

async function refresh(req, res, next) {
  try {
    const rawRefreshToken = req.cookies?.refresh_token;
    const result = await rotateRefreshToken(rawRefreshToken, req, res);
    if (!result.ok) {
      return res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
    }

    issueCsrfCookie(res);
    await logAudit({
      action: 'token_refreshed',
      actor: result.user._id,
      targetType: 'User',
      targetId: result.user._id,
      department: result.user.department?._id || result.user.department,
      req,
    });

    return res.json({ user: result.user.toSelfProfile() });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    const rawRefreshToken = req.cookies?.refresh_token;
    await revokeSession(rawRefreshToken);
    clearAuthCookies(res);
    issueCsrfCookie(res);

    await logAudit({
      action: 'logout',
      actor: req.user?._id || null,
      targetType: 'User',
      targetId: req.user?._id || '',
      department: req.user?.department?._id || req.user?.department || null,
      req,
    });

    return res.json({ message: 'Logged out successfully' });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res) {
  return res.json({ user: req.user.toSelfProfile() });
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id)
      .select('+passwordHash')
      .populate('department', 'code name accentColor isActive');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const matches = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matches) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
    await user.save();

    await revokeAllUserSessions(user._id);
    await issueSessionTokens(user, req, res);
    issueCsrfCookie(res);

    await logAudit({
      action: 'password_changed',
      actor: user._id,
      targetType: 'User',
      targetId: user._id,
      department: user.department?._id || user.department,
      req,
    });

    return res.json({ message: 'Password updated successfully' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getCsrfToken,
  register,
  login,
  refresh,
  logout,
  me,
  changePassword,
};
