const express = require('express');
const { z } = require('zod');
const asyncHandler = require('../utils/asyncHandler');
const {
  listAccounts,
  createAccount,
  getAccountById,
  updateAccount,
  deleteAccount,
  listMovements,
  createMovement,
  deleteMovement,
  createTransfer,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  exportAccountStatement,
} = require('../services/financeService');
const {
  HESAP_TIPLERI,
  KATEGORI_TIPLERI,
  ISLEM_TIPLERI,
} = require('../constants/finance');

const router = express.Router();

const createAccountSchema = z.object({
  ad: z.string().min(1, 'Hesap adı zorunlu'),
  hesapTipi: z.enum(HESAP_TIPLERI, {
    errorMap: () => ({ message: 'Geçersiz hesap tipi' }),
  }),
  aciklama: z.string().max(500).optional().or(z.literal('')),
});

const updateAccountSchema = createAccountSchema.partial();

const movementFiltersSchema = z
  .object({
    page: z.coerce.number().int().positive().optional(),
    pageSize: z.coerce.number().int().positive().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    kategoriId: z.string().optional(),
    islemTipi: z.enum(ISLEM_TIPLERI, {
      errorMap: () => ({ message: 'Geçersiz işlem tipi' }),
    }).optional(),
    search: z.string().optional(),
  })
  .partial();

const createMovementSchema = z.object({
  tutar: z.coerce.number().positive('Tutar pozitif olmalıdır'),
  islemTipi: z.enum(['GELIR', 'GIDER']),
  islemTarihi: z.coerce.date(),
  kategoriId: z.string().optional(),
  aciklama: z.string().max(500).optional().or(z.literal('')),
});

const createTransferSchema = z.object({
  kaynakHesapId: z.string().min(1),
  hedefHesapId: z.string().min(1),
  tutar: z.coerce.number().positive('Tutar pozitif olmalıdır'),
  islemTarihi: z.coerce.date(),
  aciklama: z.string().max(500).optional().or(z.literal('')),
});

const categorySchema = z.object({
  ad: z.string().min(1, 'Kategori adı zorunlu'),
  islemTipi: z.enum(KATEGORI_TIPLERI, {
    errorMap: () => ({ message: 'Kategori yalnızca gelir veya gider olabilir' }),
  }),
});

const updateCategorySchema = categorySchema.partial();

const exportSchema = movementFiltersSchema.extend({
  format: z.enum(['csv', 'pdf']),
});

router.get(
  '/accounts',
  asyncHandler(async (req, res) => {
    const result = await listAccounts({
      tenantId: req.context.tenantId,
      kullaniciId: req.context.kullaniciId,
    });

    res.json(result);
  })
);

router.post(
  '/accounts',
  asyncHandler(async (req, res) => {
    const payload = createAccountSchema.parse(req.body);

    const account = await createAccount({
      tenantId: req.context.tenantId,
      kullaniciId: req.context.kullaniciId,
      payload,
    });

    res.status(201).json({ account });
  })
);

router.get(
  '/accounts/:hesapId',
  asyncHandler(async (req, res) => {
    const account = await getAccountById({
      tenantId: req.context.tenantId,
      kullaniciId: req.context.kullaniciId,
      hesapId: req.params.hesapId,
    });

    res.json({ account });
  })
);

router.put(
  '/accounts/:hesapId',
  asyncHandler(async (req, res) => {
    const payload = updateAccountSchema.parse(req.body);

    const account = await updateAccount({
      tenantId: req.context.tenantId,
      kullaniciId: req.context.kullaniciId,
      hesapId: req.params.hesapId,
      payload,
    });

    res.json({ account });
  })
);

router.delete(
  '/accounts/:hesapId',
  asyncHandler(async (req, res) => {
    await deleteAccount({
      tenantId: req.context.tenantId,
      kullaniciId: req.context.kullaniciId,
      hesapId: req.params.hesapId,
    });

    res.status(204).send();
  })
);

router.get(
  '/accounts/:hesapId/movements',
  asyncHandler(async (req, res) => {
    const filters = movementFiltersSchema.parse(req.query);

    const movements = await listMovements({
      tenantId: req.context.tenantId,
      kullaniciId: req.context.kullaniciId,
      hesapId: req.params.hesapId,
      filters,
    });

    res.json(movements);
  })
);

router.post(
  '/accounts/:hesapId/movements',
  asyncHandler(async (req, res) => {
    const payload = createMovementSchema.parse(req.body);

    const movement = await createMovement({
      tenantId: req.context.tenantId,
      kullaniciId: req.context.kullaniciId,
      hesapId: req.params.hesapId,
      payload,
    });

    res.status(201).json({ movement });
  })
);

router.delete(
  '/movements/:hareketId',
  asyncHandler(async (req, res) => {
    await deleteMovement({
      tenantId: req.context.tenantId,
      kullaniciId: req.context.kullaniciId,
      hareketId: req.params.hareketId,
    });

    res.status(204).send();
  })
);

router.post(
  '/transfers',
  asyncHandler(async (req, res) => {
    const payload = createTransferSchema.parse(req.body);

    const result = await createTransfer({
      tenantId: req.context.tenantId,
      kullaniciId: req.context.kullaniciId,
      payload,
    });

    res.status(201).json(result);
  })
);

router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const categories = await listCategories({
      tenantId: req.context.tenantId,
      kullaniciId: req.context.kullaniciId,
    });

    res.json({ categories });
  })
);

router.post(
  '/categories',
  asyncHandler(async (req, res) => {
    const payload = categorySchema.parse(req.body);

    const category = await createCategory({
      tenantId: req.context.tenantId,
      kullaniciId: req.context.kullaniciId,
      payload,
    });

    res.status(201).json({ category });
  })
);

router.put(
  '/categories/:kategoriId',
  asyncHandler(async (req, res) => {
    const payload = updateCategorySchema.parse(req.body);

    const category = await updateCategory({
      tenantId: req.context.tenantId,
      kullaniciId: req.context.kullaniciId,
      kategoriId: req.params.kategoriId,
      payload,
    });

    res.json({ category });
  })
);

router.delete(
  '/categories/:kategoriId',
  asyncHandler(async (req, res) => {
    await deleteCategory({
      tenantId: req.context.tenantId,
      kullaniciId: req.context.kullaniciId,
      kategoriId: req.params.kategoriId,
    });

    res.status(204).send();
  })
);

router.get(
  '/accounts/:hesapId/statement/export',
  asyncHandler(async (req, res) => {
    const options = exportSchema.parse(req.query);

    const exportResult = await exportAccountStatement({
      tenantId: req.context.tenantId,
      kullaniciId: req.context.kullaniciId,
      hesapId: req.params.hesapId,
      format: options.format,
      filters: options,
    });

    res.setHeader('Content-Type', exportResult.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${exportResult.fileName}"`);
    res.send(exportResult.buffer);
  })
);

module.exports = router;
