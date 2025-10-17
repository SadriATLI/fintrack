const fs = require('fs');
const path = require('path');
const prisma = require('../../src/prisma');

const testDbPath = path.join(__dirname, '..', '..', 'prisma', 'test.db');
const migrationsDir = path.join(__dirname, '..', '..', 'prisma', 'migrations');

function readMigrationStatements(filePath) {
  const sql = fs.readFileSync(filePath, 'utf8');
  return sql
    .split(/;\s*\n/)
    .map((statement) => statement.trim())
    .filter(Boolean)
    .map((statement) => `${statement};`);
}

async function applyMigrations() {
  const directories = fs
    .readdirSync(migrationsDir)
    .filter((entry) => fs.statSync(path.join(migrationsDir, entry)).isDirectory())
    .sort();

  for (const directory of directories) {
    const migrationFile = path.join(migrationsDir, directory, 'migration.sql');
    if (!fs.existsSync(migrationFile)) {
      // eslint-disable-next-line no-continue
      continue;
    }

    const statements = readMigrationStatements(migrationFile);
    // eslint-disable-next-line no-restricted-syntax
    for (const statement of statements) {
      // sqlite executes single statement per call
      // eslint-disable-next-line no-await-in-loop
      await prisma.$executeRawUnsafe(statement);
    }
  }
}

async function setupTestDatabase() {
  if (fs.existsSync(testDbPath)) {
    fs.unlinkSync(testDbPath);
  }

  process.env.DATABASE_URL = process.env.DATABASE_URL || 'file:./prisma/test.db';

  await prisma.$connect();
  await applyMigrations();
}

async function truncateAllData() {
  await prisma.hesapHareketi.deleteMany();
  await prisma.kategori.deleteMany();
  await prisma.hesap.deleteMany();
  await prisma.kullanici.deleteMany();
}

async function teardownTestDatabase() {
  await prisma.$disconnect();
  if (fs.existsSync(testDbPath)) {
    fs.unlinkSync(testDbPath);
  }
}

module.exports = {
  setupTestDatabase,
  truncateAllData,
  teardownTestDatabase,
};
