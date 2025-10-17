const jwt = require('jsonwebtoken');
const config = require('../config');

const ACCESS_COOKIE_NAME = 'accessToken';
const REFRESH_COOKIE_NAME = 'refreshToken';

function signAccessToken(user) {
  const payload = {
    sub: user.id,
    tenantId: user.tenantId,
    tokenVersion: user.refreshTokenVersion,
  };

  return jwt.sign(payload, config.accessTokenSecret, {
    expiresIn: config.accessTokenTtlSeconds,
  });
}

function signRefreshToken(user) {
  const payload = {
    sub: user.id,
    tenantId: user.tenantId,
    tokenVersion: user.refreshTokenVersion,
  };

  return jwt.sign(payload, config.refreshTokenSecret, {
    expiresIn: config.refreshTokenTtlSeconds,
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, config.accessTokenSecret);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, config.refreshTokenSecret);
}

function getBaseCookieOptions() {
  const base = {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: 'lax',
    path: '/',
  };

  if (config.cookieDomain) {
    base.domain = config.cookieDomain;
  }

  return base;
}

function setAuthCookies(res, { accessToken, refreshToken }) {
  const baseOptions = getBaseCookieOptions();

  res.cookie(ACCESS_COOKIE_NAME, accessToken, {
    ...baseOptions,
    maxAge: config.accessTokenTtlMs,
  });

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    ...baseOptions,
    maxAge: config.refreshTokenTtlMs,
  });
}

function clearAuthCookies(res) {
  const baseOptions = getBaseCookieOptions();

  res.clearCookie(ACCESS_COOKIE_NAME, baseOptions);
  res.clearCookie(REFRESH_COOKIE_NAME, baseOptions);
}

module.exports = {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  setAuthCookies,
  clearAuthCookies,
};
