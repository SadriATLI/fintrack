const {
  verifyAccessToken,
  ACCESS_COOKIE_NAME,
} = require('../services/tokenService');
const { UnauthorizedError } = require('../errors');

function extractAccessToken(req) {
  const cookieToken = req.cookies?.[ACCESS_COOKIE_NAME];
  if (cookieToken) {
    return cookieToken;
  }

  const authHeader = req.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }

  return undefined;
}

function authMiddleware(req, res, next) {
  const token = extractAccessToken(req);

  if (!token) {
    return next(new UnauthorizedError());
  }

  try {
    const payload = verifyAccessToken(token);
    req.auth = {
      userId: payload.sub,
      tenantId: payload.tenantId,
      tokenVersion: payload.tokenVersion,
    };
    return next();
  } catch (error) {
    return next(new UnauthorizedError());
  }
}

module.exports = authMiddleware;
