const dotenv = require('dotenv');

dotenv.config();

const env = process.env;

const config = {
  port: Number(env.PORT) || 4000,
  accessTokenSecret: env.ACCESS_TOKEN_SECRET || 'fintrack-access-secret',
  refreshTokenSecret: env.REFRESH_TOKEN_SECRET || 'fintrack-refresh-secret',
  accessTokenTtlSeconds: Number(env.ACCESS_TOKEN_TTL_SECONDS) || 900, // 15 minutes
  refreshTokenTtlSeconds: Number(env.REFRESH_TOKEN_TTL_SECONDS) || 604800, // 7 days
  cookieSecure: env.COOKIE_SECURE === 'true',
  cookieDomain: env.COOKIE_DOMAIN || undefined,
};

config.accessTokenTtlMs = config.accessTokenTtlSeconds * 1000;
config.refreshTokenTtlMs = config.refreshTokenTtlSeconds * 1000;

module.exports = config;
