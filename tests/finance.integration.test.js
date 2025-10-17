process.env.DATABASE_URL = process.env.DATABASE_URL || 'file:./prisma/test.db';

const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/prisma');
const {
  setupTestDatabase,
  truncateAllData,
  teardownTestDatabase,
} = require('./helpers/database');

beforeAll(async () => {
  await setupTestDatabase();
});

afterEach(async () => {
  await truncateAllData();
});

afterAll(async () => {
  await teardownTestDatabase();
});

async function registerUser({ tenantId = 'tenant-a', email }) {
  const password = 'Parola123!';

  const response = await request(app)
    .post('/auth/register')
    .send({
      tenantId,
      email,
      password,
      ad: 'Ali',
      soyad: 'Veli',
    })
    .expect(201);

  return {
    cookies: response.headers['set-cookie'],
    user: response.body.user,
  };
}

describe('Kasa/Banka yönetimi', () => {
  test('hesap hareketleri bakiye hesaplamasını günceller', async () => {
    const { cookies } = await registerUser({ tenantId: 'tenant-b', email: 'user1@example.com' });

    const kategoriRes = await request(app)
      .post('/finance/categories')
      .set('Cookie', cookies)
      .send({ ad: 'Satış', islemTipi: 'GELIR' })
      .expect(201);

    const kategoriId = kategoriRes.body.category.id;

    const accountRes = await request(app)
      .post('/finance/accounts')
      .set('Cookie', cookies)
      .send({ ad: 'Merkez Kasa', hesapTipi: 'KASA', aciklama: '' })
      .expect(201);

    const hesapId = accountRes.body.account.id;

    await request(app)
      .post(`/finance/accounts/${hesapId}/movements`)
      .set('Cookie', cookies)
      .send({
        tutar: '100.50',
        islemTipi: 'GELIR',
        islemTarihi: '2024-01-01',
        kategoriId,
        aciklama: 'Nakit satış',
      })
      .expect(201);

    await request(app)
      .post(`/finance/accounts/${hesapId}/movements`)
      .set('Cookie', cookies)
      .send({
        tutar: '40',
        islemTipi: 'GIDER',
        islemTarihi: '2024-01-05',
        aciklama: 'Ofis gideri',
      })
      .expect(201);

    const listRes = await request(app)
      .get('/finance/accounts')
      .set('Cookie', cookies)
      .expect(200);

    expect(listRes.body.toplamBakiye).toBe('60.5');
    expect(listRes.body.hesaplar).toHaveLength(1);
    expect(listRes.body.hesaplar[0]).toMatchObject({
      ad: 'Merkez Kasa',
      bakiye: '60.5',
      toplamGelir: '100.5',
      toplamGider: '40',
    });

    const detailRes = await request(app)
      .get(`/finance/accounts/${hesapId}`)
      .set('Cookie', cookies)
      .expect(200);

    expect(detailRes.body.account.bakiye).toBe('60.5');
    expect(detailRes.body.account.hareketSayisi).toBe(2);

    const movementsRes = await request(app)
      .get(`/finance/accounts/${hesapId}/movements?page=1&pageSize=10`)
      .set('Cookie', cookies)
      .expect(200);

    expect(movementsRes.body.totalCount).toBe(2);
    expect(movementsRes.body.items[0].islemTipi).toBe('GIDER');
    expect(movementsRes.body.items[1].islemTipi).toBe('GELIR');
  });

  test('virman işlemi çift hareket oluşturur ve silindiğinde bakiyeyi geri alır', async () => {
    const { cookies } = await registerUser({ tenantId: 'tenant-c', email: 'user2@example.com' });

    const kasaRes = await request(app)
      .post('/finance/accounts')
      .set('Cookie', cookies)
      .send({ ad: 'Kasa', hesapTipi: 'KASA' })
      .expect(201);

    const bankaRes = await request(app)
      .post('/finance/accounts')
      .set('Cookie', cookies)
      .send({ ad: 'Banka', hesapTipi: 'BANKA' })
      .expect(201);

    const kasaId = kasaRes.body.account.id;
    const bankaId = bankaRes.body.account.id;

    const transferRes = await request(app)
      .post('/finance/transfers')
      .set('Cookie', cookies)
      .send({
        kaynakHesapId: kasaId,
        hedefHesapId: bankaId,
        tutar: '250',
        islemTarihi: '2024-02-10',
        aciklama: 'Gün sonu',
      })
      .expect(201);

    expect(transferRes.body.giden.islemTipi).toBe('TRANSFER_GIDEN');
    expect(transferRes.body.gelen.islemTipi).toBe('TRANSFER_GELEN');

    const kasaDetay = await request(app)
      .get(`/finance/accounts/${kasaId}`)
      .set('Cookie', cookies)
      .expect(200);
    const bankaDetay = await request(app)
      .get(`/finance/accounts/${bankaId}`)
      .set('Cookie', cookies)
      .expect(200);

    expect(kasaDetay.body.account.bakiye).toBe('-250');
    expect(bankaDetay.body.account.bakiye).toBe('250');

    await request(app)
      .delete(`/finance/movements/${transferRes.body.giden.id}`)
      .set('Cookie', cookies)
      .expect(204);

    const kasaFinal = await request(app)
      .get(`/finance/accounts/${kasaId}`)
      .set('Cookie', cookies)
      .expect(200);
    const bankaFinal = await request(app)
      .get(`/finance/accounts/${bankaId}`)
      .set('Cookie', cookies)
      .expect(200);

    expect(kasaFinal.body.account.bakiye).toBe('0');
    expect(bankaFinal.body.account.bakiye).toBe('0');

    const hareketAdedi = await prisma.hesapHareketi.count();
    expect(hareketAdedi).toBe(0);
  });

  test('tenant izolasyonu hesap ve hareketlerde uygulanır', async () => {
    const tenantA = await registerUser({ tenantId: 'tenant-d', email: 'tenantA@example.com' });
    const tenantB = await registerUser({ tenantId: 'tenant-e', email: 'tenantB@example.com' });

    const hesapRes = await request(app)
      .post('/finance/accounts')
      .set('Cookie', tenantA.cookies)
      .send({ ad: 'Tenant A Hesabı', hesapTipi: 'KASA' })
      .expect(201);

    const hesapId = hesapRes.body.account.id;

    await request(app)
      .get(`/finance/accounts/${hesapId}`)
      .set('Cookie', tenantB.cookies)
      .expect(404);

    await request(app)
      .post(`/finance/accounts/${hesapId}/movements`)
      .set('Cookie', tenantB.cookies)
      .send({
        tutar: '10',
        islemTipi: 'GELIR',
        islemTarihi: '2024-03-01',
      })
      .expect(404);
  });

  test('hesap ekstresi csv olarak dışa aktarılabilir', async () => {
    const { cookies } = await registerUser({ tenantId: 'tenant-f', email: 'user3@example.com' });

    const hesapRes = await request(app)
      .post('/finance/accounts')
      .set('Cookie', cookies)
      .send({ ad: 'Rapor Hesabı', hesapTipi: 'BANKA' })
      .expect(201);

    const hesapId = hesapRes.body.account.id;

    await request(app)
      .post(`/finance/accounts/${hesapId}/movements`)
      .set('Cookie', cookies)
      .send({
        tutar: '500',
        islemTipi: 'GELIR',
        islemTarihi: '2024-04-01',
        aciklama: 'Hizmet geliri',
      })
      .expect(201);

    const exportRes = await request(app)
      .get(`/finance/accounts/${hesapId}/statement/export?format=csv`)
      .set('Cookie', cookies)
      .expect(200);

    expect(exportRes.headers['content-type']).toContain('text/csv');
    expect(exportRes.headers['content-disposition']).toContain('hesap-ekstresi');
    expect(exportRes.text).toContain('Hizmet geliri');
  });
});
