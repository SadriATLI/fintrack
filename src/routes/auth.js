const express = require('express');
const { z } = require('zod');
const asyncHandler = require('../utils/asyncHandler');
const authMiddleware = require('../middleware/auth');
const tenantContextMiddleware = require('../middleware/tenant');
const {
  createTenantUser,
  authenticateTenantUser,
  rotateTokensFromRefresh,
  logoutUser,
  sanitizeUser,
} = require('../services/authService');
const {
  setAuthCookies,
  clearAuthCookies,
  REFRESH_COOKIE_NAME,
} = require('../services/tokenService');
const { UnauthorizedError } = require('../errors');
const prisma = require('../prisma');
const { createTenantRepository } = require('../repositories/tenantRepository');

const router = express.Router();

const baseAuthSchema = z.object({
  tenantId: z.string().min(1, 'Tenant zorunlu'),
  email: z.string().email('Geçerli bir e-posta adresi girin'),
  password: z
    .string()
    .min(8, 'Parola en az 8 karakter olmalı'),
});

const registerSchema = baseAuthSchema.extend({
  ad: z.string().min(1, 'Ad zorunlu'),
  soyad: z.string().min(1, 'Soyadı zorunlu'),
});

const forgotPasswordSchema = z.object({
  tenantId: z.string().min(1),
  email: z.string().email(),
});

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const payload = registerSchema.parse(req.body);
    const result = await createTenantUser(payload);

    setAuthCookies(res, result.tokens);

    res.status(201).json({
      user: result.user,
    });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const payload = baseAuthSchema.parse(req.body);
    const result = await authenticateTenantUser(payload);

    setAuthCookies(res, result.tokens);

    res.json({
      user: result.user,
    });
  })
);

router.post(
  '/logout',
  authMiddleware,
  tenantContextMiddleware,
  asyncHandler(async (req, res) => {
    await logoutUser({
      tenantId: req.auth.tenantId,
      userId: req.auth.userId,
    });

    clearAuthCookies(res);

    res.status(204).send();
  })
);

router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

    if (!refreshToken) {
      throw new UnauthorizedError('Yenileme anahtarı eksik');
    }

    const result = await rotateTokensFromRefresh(refreshToken);

    setAuthCookies(res, result.tokens);

    res.json({
      user: result.user,
    });
  })
);

router.get(
  '/me',
  authMiddleware,
  tenantContextMiddleware,
  asyncHandler(async (req, res) => {
    const tenantRepo = req.context?.repositories?.users || createTenantRepository(prisma, req.auth.tenantId);
    const user = await tenantRepo.getUserById(req.auth.userId);

    res.json({
      user: sanitizeUser(user),
    });
  })
);

router.post(
  '/forgot-password',
  asyncHandler(async (req, res) => {
    const payload = forgotPasswordSchema.parse(req.body);

    // Gizlilik için tekdüze yanıt
    const tenantRepo = createTenantRepository(prisma, payload.tenantId);
    const user = await tenantRepo.getUserByEmail(payload.email);

    if (user) {
      // Burada gerçekte e-posta gönderimi yapılmalıdır.
      // Şimdilik kullanıcı varlığını doğrulamış oluyoruz.
    }

    res.json({
      message: 'Şifre sıfırlama talimatları e-posta adresinize gönderildi (simülasyon).',
    });
  })
);

module.exports = router;
