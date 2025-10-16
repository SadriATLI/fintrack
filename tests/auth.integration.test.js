process.env.DATABASE_URL = process.env.DATABASE_URL || 'file:./prisma/test.db';

const request = require('supertest');
const fs = require('fs');
const path = require('path');
const app = require('../src/app');
const prisma = require('../src/prisma');
const { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } = require('../src/services/tokenService');

const testDbPath = path.join(__dirname, '..', 'prisma', 'test.db');

beforeAll(async () => {
  if (fs.existsSync(testDbPath)) {
    fs.unlinkSync(testDbPath);
  }
  await prisma.$connect();

  const migrationSql = fs.readFileSync(
    path.join(
      __dirname,
      '..',
      'prisma',
      'migrations',
      '20231016063000_init',
      'migration.sql'
    ),
    'utf8'
  );

  const statements = migrationSql
    .split(/;\s*\n/)
    .map((statement) => statement.trim())
    .filter(Boolean);

  // eslint-disable-next-line no-restricted-syntax
  for (const statement of statements) {
    await prisma.$executeRawUnsafe(`${statement};`);
  }
});

afterEach(async () => {
  await prisma.kullanici.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
  if (fs.existsSync(testDbPath)) {
    fs.unlinkSync(testDbPath);
  }
});

function expectAuthCookies(setCookieHeader) {
  expect(setCookieHeader).toEqual(
    expect.arrayContaining([
      expect.stringContaining(`${ACCESS_COOKIE_NAME}=`),
      expect.stringContaining(`${REFRESH_COOKIE_NAME}=`),
    ])
  );
}

describe('Authentication flow', () => {
  const tenantId = 'tenant-a';
  const email = 'user@example.com';
  const password = 'Parola123!';

  test('registers a new user and returns tokens', async () => {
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

    expect(response.body.user).toMatchObject({
      email,
      tenantId,
      ad: 'Ali',
      soyad: 'Veli',
    });

    expectAuthCookies(response.headers['set-cookie']);

    const userRecord = await prisma.kullanici.findFirst({
      where: { tenantId, email },
    });

    expect(userRecord).toBeTruthy();
    expect(userRecord.refreshTokenVersion).toBe(1);
  });

  test('logs in an existing user', async () => {
    await request(app)
      .post('/auth/register')
      .send({
        tenantId,
        email,
        password,
        ad: 'Ali',
        soyad: 'Veli',
      })
      .expect(201);

    const response = await request(app)
      .post('/auth/login')
      .send({ tenantId, email, password })
      .expect(200);

    expectAuthCookies(response.headers['set-cookie']);
    expect(response.body.user.email).toBe(email);
  });

  test('refresh token rotates and invalidates previous token', async () => {
    const registerResponse = await request(app)
      .post('/auth/register')
      .send({
        tenantId,
        email,
        password,
        ad: 'Ali',
        soyad: 'Veli',
      })
      .expect(201);

    const initialCookies = registerResponse.headers['set-cookie'];

    const refreshResponse = await request(app)
      .post('/auth/refresh')
      .set('Cookie', initialCookies)
      .expect(200);

    expectAuthCookies(refreshResponse.headers['set-cookie']);

    // Using the original refresh token again should fail after rotation
    await request(app)
      .post('/auth/refresh')
      .set('Cookie', initialCookies)
      .expect(401);
  });

  test('logout clears cookies and bumps refresh token version', async () => {
    const registerResponse = await request(app)
      .post('/auth/register')
      .send({
        tenantId,
        email,
        password,
        ad: 'Ali',
        soyad: 'Veli',
      })
      .expect(201);

    const authCookies = registerResponse.headers['set-cookie'];

    await request(app).post('/auth/logout').set('Cookie', authCookies).expect(204);

    const meResponse = await request(app)
      .get('/auth/me')
      .set('Cookie', authCookies)
      .expect(401);

    expect(meResponse.body.message).toBe('Yetkisiz erişim');
  });

  test('enforces tenant isolation', async () => {
    await request(app)
      .post('/auth/register')
      .send({
        tenantId,
        email,
        password,
        ad: 'Ali',
        soyad: 'Veli',
      })
      .expect(201);

    await request(app)
      .post('/auth/register')
      .send({
        tenantId: 'tenant-b',
        email,
        password,
        ad: 'Ayşe',
        soyad: 'Yılmaz',
      })
      .expect(201);

    const loginResponse = await request(app)
      .post('/auth/login')
      .send({ tenantId: 'tenant-b', email, password })
      .expect(200);

    expect(loginResponse.body.user.tenantId).toBe('tenant-b');
  });
});
