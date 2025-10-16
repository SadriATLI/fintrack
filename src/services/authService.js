const bcrypt = require('bcryptjs');
const prisma = require('../prisma');
const { createTenantRepository } = require('../repositories/tenantRepository');
const {
  ValidationError,
  UnauthorizedError,
  AppError,
} = require('../errors');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require('./tokenService');

function sanitizeUser(user) {
  if (!user) {
    return null;
  }

  const {
    sifreHash,
    refreshTokenVersion,
    ...rest
  } = user;
  return rest;
}

async function createTenantUser({ tenantId, email, password, ad, soyad }) {
  const tenantRepo = createTenantRepository(prisma, tenantId);

  const existing = await tenantRepo.getUserByEmail(email);
  if (existing) {
    throw new AppError('Bu e-posta adresi zaten kayıtlı', 409);
  }

  const sifreHash = await bcrypt.hash(password, 10);

  const user = await tenantRepo.createUser({
    email,
    sifreHash,
    ad,
    soyad,
  });

  return issueTokenPairForUser(tenantRepo, user);
}

async function authenticateTenantUser({ tenantId, email, password }) {
  const tenantRepo = createTenantRepository(prisma, tenantId);

  const user = await tenantRepo.getUserByEmail(email);
  if (!user) {
    throw new UnauthorizedError('E-posta veya parola hatalı');
  }

  const isValidPassword = await bcrypt.compare(password, user.sifreHash);
  if (!isValidPassword) {
    throw new UnauthorizedError('E-posta veya parola hatalı');
  }

  return issueTokenPairForUser(tenantRepo, user);
}

async function issueTokenPairForUser(tenantRepo, user) {
  const updatedUser = await tenantRepo.incrementRefreshTokenVersion(user.id);

  const accessToken = signAccessToken({
    ...updatedUser,
    tenantId: tenantRepo.tenantId,
    refreshTokenVersion: updatedUser.refreshTokenVersion,
  });

  const refreshToken = signRefreshToken({
    ...updatedUser,
    tenantId: tenantRepo.tenantId,
    refreshTokenVersion: updatedUser.refreshTokenVersion,
  });

  return {
    user: sanitizeUser(updatedUser),
    tokens: {
      accessToken,
      refreshToken,
    },
  };
}

async function rotateTokensFromRefresh(refreshToken) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch (error) {
    throw new UnauthorizedError('Geçersiz yenileme anahtarı');
  }

  const tenantRepo = createTenantRepository(prisma, payload.tenantId);
  const user = await tenantRepo.getUserById(payload.sub);

  if (!user || user.refreshTokenVersion !== payload.tokenVersion) {
    throw new UnauthorizedError('Geçersiz yenileme anahtarı');
  }

  return issueTokenPairForUser(tenantRepo, user);
}

async function logoutUser({ tenantId, userId }) {
  const tenantRepo = createTenantRepository(prisma, tenantId);
  await tenantRepo.incrementRefreshTokenVersion(userId);
}

module.exports = {
  sanitizeUser,
  createTenantUser,
  authenticateTenantUser,
  rotateTokensFromRefresh,
  logoutUser,
};
