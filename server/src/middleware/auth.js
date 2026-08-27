const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'greenpulse-dev-secret';

function sign(user) {
  return jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
}

async function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: { code: 'NO_TOKEN', message: 'Authentication required' } });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(payload.id);
    if (!user || user.suspended) return res.status(401).json({ error: { code: 'INVALID_USER', message: 'User invalid or suspended' } });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: { code: 'BAD_TOKEN', message: 'Invalid or expired token' } });
  }
}

// Optional auth: sets req.user if valid token present, otherwise continues
async function optionalAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (token) {
      const payload = jwt.verify(token, JWT_SECRET);
      const user = await User.findById(payload.id);
      if (user && !user.suspended) req.user = user;
    }
  } catch {
    // Ignore invalid tokens for optional auth
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: `Requires role: ${roles.join(', ')}` } });
    }
    next();
  };
}

function requireApprovedOrg(req, res, next) {
  if (req.user.role !== 'organization') {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Organization account required' } });
  }
  if (req.user.orgInfo.approvalStatus !== 'approved') {
    return res.status(403).json({ error: { code: 'ORG_NOT_APPROVED', message: 'Organization not approved yet' } });
  }
  next();
}

module.exports = { sign, auth, optionalAuth, requireRole, requireApprovedOrg, JWT_SECRET };
