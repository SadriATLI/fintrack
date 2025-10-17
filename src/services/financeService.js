const { randomUUID } = require('crypto');
const { Prisma } = require('@prisma/client');
const prisma = require('../prisma');
const {
  ValidationError,
  NotFoundError,
} = require('../errors');
const {
  HESAP_TIPLERI,
  ISLEM_TIPLERI,
  GELIR_ISLEM_TIPLERI,
  GIDER_ISLEM_TIPLERI,
  KATEGORI_TIPLERI,
  ISLEM_TIPI_BAKIYE_KATSAYISI,
} = require('../constants/finance');
const {
  toDecimal,
  decimalToString,
} = require('../utils/decimal');
const { buildAccountStatementExport } = require('../utils/exporter');

const { Decimal } = Prisma;

function assertAllowed(value, allowed, message) {
  if (!allowed.includes(value)) {
    throw new ValidationError(message);
  }
}

function parseDate(value, message = 'Geçerli bir tarih girin') {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ValidationError(message);
  }
  return date;
}

function ensurePositiveDecimal(raw, message = 'Tutar pozitif olmalıdır') {
  const decimal = toDecimal(raw);
  if (decimal.lte(0)) {
    throw new ValidationError(message);
  }
  return decimal;
}

function serializeAccount(account, summary = {}) {
  return {
    id: account.id,
    tenantId: account.tenantId,
    kullaniciId: account.kullaniciId,
    ad: account.ad,
    hesapTipi: account.hesapTipi,
    aciklama: account.aciklama,
    bakiye: decimalToString(account.bakiye),
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
    toplamGelir: decimalToString(summary.toplamGelir || new Decimal(0)),
    toplamGider: decimalToString(summary.toplamGider || new Decimal(0)),
  };
}

function serializeCategory(category) {
  return {
    id: category.id,
    tenantId: category.tenantId,
    kullaniciId: category.kullaniciId,
    ad: category.ad,
    islemTipi: category.islemTipi,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
  };
}

function serializeMovement(movement) {
  return {
    id: movement.id,
    tenantId: movement.tenantId,
    kullaniciId: movement.kullaniciId,
    hesapId: movement.hesapId,
    kategoriId: movement.kategoriId,
    islemTipi: movement.islemTipi,
    tutar: decimalToString(movement.tutar),
    aciklama: movement.aciklama,
    islemTarihi: movement.islemTarihi,
    islemGrupId: movement.islemGrupId,
    createdAt: movement.createdAt,
    updatedAt: movement.updatedAt,
    kategori: movement.kategori ? serializeCategory(movement.kategori) : null,
  };
}

async function ensureAccount({ tenantId, kullaniciId, hesapId }) {
  const account = await prisma.hesap.findFirst({
    where: {
      id: hesapId,
      tenantId,
      kullaniciId,
    },
  });

  if (!account) {
    throw new NotFoundError('Hesap bulunamadı');
  }

  return account;
}

async function ensureCategory({ tenantId, kullaniciId, kategoriId }) {
  if (!kategoriId) {
    return null;
  }

  const category = await prisma.kategori.findFirst({
    where: {
      id: kategoriId,
      tenantId,
      kullaniciId,
    },
  });

  if (!category) {
    throw new NotFoundError('Kategori bulunamadı');
  }

  return category;
}

async function ensureMovement({ tenantId, kullaniciId, hareketId }) {
  const movement = await prisma.hesapHareketi.findFirst({
    where: {
      id: hareketId,
      tenantId,
      kullaniciId,
    },
    include: {
      kategori: true,
    },
  });

  if (!movement) {
    throw new NotFoundError('Hareket bulunamadı');
  }

  return movement;
}

async function listAccounts({ tenantId, kullaniciId }) {
  const [accounts, grouped] = await Promise.all([
    prisma.hesap.findMany({
      where: {
        tenantId,
        kullaniciId,
      },
      orderBy: {
        createdAt: 'asc',
      },
    }),
    prisma.hesapHareketi.groupBy({
      by: ['hesapId', 'islemTipi'],
      where: {
        tenantId,
        kullaniciId,
      },
      _sum: {
        tutar: true,
      },
    }),
  ]);

  const summaryByAccount = new Map();

  grouped.forEach((row) => {
    const sum = row._sum?.tutar ? toDecimal(row._sum.tutar) : new Decimal(0);
    const entry = summaryByAccount.get(row.hesapId) || {
      toplamGelir: new Decimal(0),
      toplamGider: new Decimal(0),
    };

    if (GELIR_ISLEM_TIPLERI.includes(row.islemTipi)) {
      entry.toplamGelir = entry.toplamGelir.add(sum);
    } else {
      entry.toplamGider = entry.toplamGider.add(sum);
    }

    summaryByAccount.set(row.hesapId, entry);
  });

  let toplamBakiye = new Decimal(0);
  const hesaplar = accounts.map((account) => {
    toplamBakiye = toplamBakiye.add(account.bakiye);
    return serializeAccount(account, summaryByAccount.get(account.id));
  });

  return {
    toplamBakiye: decimalToString(toplamBakiye),
    hesaplar,
  };
}

async function createAccount({ tenantId, kullaniciId, payload }) {
  assertAllowed(payload.hesapTipi, HESAP_TIPLERI, 'Geçersiz hesap tipi');

  const account = await prisma.hesap.create({
    data: {
      tenantId,
      kullaniciId,
      ad: payload.ad,
      hesapTipi: payload.hesapTipi,
      aciklama: payload.aciklama || null,
    },
  });

  return serializeAccount(account);
}

async function getAccountById({ tenantId, kullaniciId, hesapId }) {
  const account = await ensureAccount({ tenantId, kullaniciId, hesapId });

  const [gelirToplam, giderToplam, hareketSayisi] = await Promise.all([
    prisma.hesapHareketi.aggregate({
      where: {
        tenantId,
        kullaniciId,
        hesapId,
        islemTipi: {
          in: GELIR_ISLEM_TIPLERI,
        },
      },
      _sum: {
        tutar: true,
      },
    }),
    prisma.hesapHareketi.aggregate({
      where: {
        tenantId,
        kullaniciId,
        hesapId,
        islemTipi: {
          in: GIDER_ISLEM_TIPLERI,
        },
      },
      _sum: {
        tutar: true,
      },
    }),
    prisma.hesapHareketi.count({
      where: {
        tenantId,
        kullaniciId,
        hesapId,
      },
    }),
  ]);

  return {
    ...serializeAccount(account, {
      toplamGelir: gelirToplam._sum.tutar || new Decimal(0),
      toplamGider: giderToplam._sum.tutar || new Decimal(0),
    }),
    hareketSayisi,
  };
}

async function updateAccount({ tenantId, kullaniciId, hesapId, payload }) {
  if (payload.hesapTipi) {
    assertAllowed(payload.hesapTipi, HESAP_TIPLERI, 'Geçersiz hesap tipi');
  }

  await ensureAccount({ tenantId, kullaniciId, hesapId });

  const account = await prisma.hesap.update({
    where: {
      id: hesapId,
    },
    data: {
      ad: payload.ad,
      hesapTipi: payload.hesapTipi,
      aciklama: payload.aciklama,
    },
  });

  return serializeAccount(account);
}

async function deleteAccount({ tenantId, kullaniciId, hesapId }) {
  await ensureAccount({ tenantId, kullaniciId, hesapId });

  const hareketAdedi = await prisma.hesapHareketi.count({
    where: {
      tenantId,
      kullaniciId,
      hesapId,
    },
  });

  if (hareketAdedi > 0) {
    throw new ValidationError('Hareket içeren hesap silinemez');
  }

  await prisma.hesap.delete({
    where: {
      id: hesapId,
    },
  });
}

function buildMovementFilters({ tenantId, kullaniciId, hesapId, filters = {} }) {
  const where = {
    tenantId,
    kullaniciId,
  };

  if (hesapId) {
    where.hesapId = hesapId;
  }

  if (filters.islemTipi) {
    assertAllowed(filters.islemTipi, ISLEM_TIPLERI, 'Geçersiz işlem tipi');
    where.islemTipi = filters.islemTipi;
  }

  if (filters.kategoriId) {
    where.kategoriId = filters.kategoriId;
  }

  if (filters.startDate || filters.endDate) {
    where.islemTarihi = {};
    if (filters.startDate) {
      where.islemTarihi.gte = parseDate(filters.startDate);
    }
    if (filters.endDate) {
      where.islemTarihi.lte = parseDate(filters.endDate);
    }
  }

  if (filters.search) {
    where.OR = [
      {
        aciklama: {
          contains: filters.search,
          mode: 'insensitive',
        },
      },
    ];
  }

  return where;
}

async function listMovements({ tenantId, kullaniciId, hesapId, filters }) {
  await ensureAccount({ tenantId, kullaniciId, hesapId });

  const page = filters?.page && filters.page > 0 ? filters.page : 1;
  const pageSize = filters?.pageSize && filters.pageSize > 0 ? Math.min(filters.pageSize, 100) : 20;
  const skip = (page - 1) * pageSize;

  const where = buildMovementFilters({ tenantId, kullaniciId, hesapId, filters });

  const [items, totalCount] = await Promise.all([
    prisma.hesapHareketi.findMany({
      where,
      include: {
        kategori: true,
      },
      orderBy: {
        islemTarihi: 'desc',
      },
      skip,
      take: pageSize,
    }),
    prisma.hesapHareketi.count({ where }),
  ]);

  return {
    items: items.map(serializeMovement),
    page,
    pageSize,
    totalCount,
  };
}

async function createMovement({ tenantId, kullaniciId, hesapId, payload }) {
  await ensureAccount({ tenantId, kullaniciId, hesapId });

  assertAllowed(payload.islemTipi, ['GELIR', 'GIDER'], 'Bu uç noktada yalnızca gelir/gider işlemleri oluşturabilirsiniz');

  const kategori = await ensureCategory({ tenantId, kullaniciId, kategoriId: payload.kategoriId });
  if (kategori && kategori.islemTipi !== payload.islemTipi) {
    throw new ValidationError('Kategori seçilen işlem tipi ile uyumlu değil');
  }

  const tutar = ensurePositiveDecimal(payload.tutar);
  const islemTarihi = parseDate(payload.islemTarihi, 'Geçerli bir işlem tarihi girin');

  const movement = await prisma.$transaction(async (tx) => {
    const createdMovement = await tx.hesapHareketi.create({
      data: {
        tenantId,
        kullaniciId,
        hesapId,
        kategoriId: kategori ? kategori.id : null,
        islemTipi: payload.islemTipi,
        tutar,
        aciklama: payload.aciklama || null,
        islemTarihi,
        islemGrupId: null,
      },
      include: {
        kategori: true,
      },
    });

    const balanceOperation = GELIR_ISLEM_TIPLERI.includes(payload.islemTipi)
      ? { increment: tutar }
      : { decrement: tutar };

    await tx.hesap.update({
      where: {
        id: hesapId,
      },
      data: {
        bakiye: balanceOperation,
      },
    });

    return createdMovement;
  });

  return serializeMovement(movement);
}

async function deleteMovement({ tenantId, kullaniciId, hareketId }) {
  const movement = await ensureMovement({ tenantId, kullaniciId, hareketId });
  const movementsToDelete = [movement];

  if (movement.islemGrupId) {
    const grouped = await prisma.hesapHareketi.findMany({
      where: {
        tenantId,
        kullaniciId,
        islemGrupId: movement.islemGrupId,
      },
      include: {
        kategori: true,
      },
    });

    if (grouped.length > 1) {
      movementsToDelete.splice(0, movementsToDelete.length, ...grouped);
    }
  }

  await prisma.$transaction(async (tx) => {
    for (const item of movementsToDelete) {
      const amount = toDecimal(item.tutar);
      const isIncome = ISLEM_TIPI_BAKIYE_KATSAYISI[item.islemTipi] > 0;
      const balanceOperation = isIncome ? { decrement: amount } : { increment: amount };

      await tx.hesap.update({
        where: {
          id: item.hesapId,
        },
        data: {
          bakiye: balanceOperation,
        },
      });

      await tx.hesapHareketi.delete({
        where: {
          id: item.id,
        },
      });
    }
  });
}

async function createTransfer({ tenantId, kullaniciId, payload }) {
  if (payload.kaynakHesapId === payload.hedefHesapId) {
    throw new ValidationError('Virman için farklı hesaplar seçilmelidir');
  }

  const [sourceAccount, targetAccount] = await Promise.all([
    ensureAccount({ tenantId, kullaniciId, hesapId: payload.kaynakHesapId }),
    ensureAccount({ tenantId, kullaniciId, hesapId: payload.hedefHesapId }),
  ]);

  const tutar = ensurePositiveDecimal(payload.tutar);
  const islemTarihi = parseDate(payload.islemTarihi, 'Geçerli bir işlem tarihi girin');
  const grupId = randomUUID();

  const result = await prisma.$transaction(async (tx) => {
    const outgoingMovement = await tx.hesapHareketi.create({
      data: {
        tenantId,
        kullaniciId,
        hesapId: sourceAccount.id,
        kategoriId: null,
        islemTipi: 'TRANSFER_GIDEN',
        tutar,
        aciklama: payload.aciklama || null,
        islemTarihi,
        islemGrupId: grupId,
      },
      include: {
        kategori: true,
      },
    });

    const incomingMovement = await tx.hesapHareketi.create({
      data: {
        tenantId,
        kullaniciId,
        hesapId: targetAccount.id,
        kategoriId: null,
        islemTipi: 'TRANSFER_GELEN',
        tutar,
        aciklama: payload.aciklama || null,
        islemTarihi,
        islemGrupId: grupId,
      },
      include: {
        kategori: true,
      },
    });

    await tx.hesap.update({
      where: {
        id: sourceAccount.id,
      },
      data: {
        bakiye: {
          decrement: tutar,
        },
      },
    });

    await tx.hesap.update({
      where: {
        id: targetAccount.id,
      },
      data: {
        bakiye: {
          increment: tutar,
        },
      },
    });

    return {
      outgoingMovement,
      incomingMovement,
    };
  });

  return {
    giden: serializeMovement(result.outgoingMovement),
    gelen: serializeMovement(result.incomingMovement),
  };
}

async function listCategories({ tenantId, kullaniciId }) {
  const categories = await prisma.kategori.findMany({
    where: {
      tenantId,
      kullaniciId,
    },
    orderBy: {
      ad: 'asc',
    },
  });

  return categories.map(serializeCategory);
}

async function createCategory({ tenantId, kullaniciId, payload }) {
  assertAllowed(payload.islemTipi, KATEGORI_TIPLERI, 'Kategori yalnızca gelir veya gider olabilir');

  const category = await prisma.kategori.create({
    data: {
      tenantId,
      kullaniciId,
      ad: payload.ad,
      islemTipi: payload.islemTipi,
    },
  });

  return serializeCategory(category);
}

async function updateCategory({ tenantId, kullaniciId, kategoriId, payload }) {
  const existing = await ensureCategory({ tenantId, kullaniciId, kategoriId });

  const nextType = payload.islemTipi || existing.islemTipi;
  assertAllowed(nextType, KATEGORI_TIPLERI, 'Kategori yalnızca gelir veya gider olabilir');

  const category = await prisma.kategori.update({
    where: {
      id: existing.id,
    },
    data: {
      ad: payload.ad,
      islemTipi: payload.islemTipi,
    },
  });

  return serializeCategory(category);
}

async function deleteCategory({ tenantId, kullaniciId, kategoriId }) {
  await ensureCategory({ tenantId, kullaniciId, kategoriId });

  await prisma.kategori.delete({
    where: {
      id: kategoriId,
    },
  });
}

async function exportAccountStatement({ tenantId, kullaniciId, hesapId, format, filters }) {
  const account = await ensureAccount({ tenantId, kullaniciId, hesapId });

  const where = buildMovementFilters({ tenantId, kullaniciId, hesapId, filters });
  const movements = await prisma.hesapHareketi.findMany({
    where,
    include: {
      kategori: true,
    },
    orderBy: {
      islemTarihi: 'asc',
    },
  });

  try {
    const exportPayload = buildAccountStatementExport(format, {
      account,
      movements,
    });

    return exportPayload;
  } catch (error) {
    throw new ValidationError('Desteklenmeyen dışa aktarma formatı');
  }
}

module.exports = {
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
};
