const jwt = require('jsonwebtoken');

/**
 * Parses a raw Cookie header string and returns the named cookie value if present.
 */
function parseCookieValue(cookieHeader, name) {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

/**
 * Extracts a JWT from an Authorization Bearer header or Cookie header.
 */
function extractTokenFromHeaders(headers = {}) {
  const authHeader = headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return parseCookieValue(headers.cookie, 'token');
}

/**
 * Verifies the request JWT and attaches decoded claims to req.user.
 */
function verifyToken(req, res, next) {
  const token = extractTokenFromHeaders(req.headers);

  if (!token) {
    return res.status(403).json({ message: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

/**
 * Role-based access control (RBAC) middleware factory.
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied: insufficient permissions' });
    }
    return next();
  };
}

module.exports = {
  verifyToken,
  authorizeRoles,
  extractTokenFromHeaders,
};
