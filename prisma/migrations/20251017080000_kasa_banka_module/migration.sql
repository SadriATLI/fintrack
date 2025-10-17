-- CreateTable
CREATE TABLE "Hesap" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tenantId" TEXT NOT NULL,
    "kullaniciId" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "hesapTipi" TEXT NOT NULL CHECK ("hesapTipi" IN ('KASA','BANKA')),
    "bakiye" DECIMAL NOT NULL DEFAULT 0,
    "aciklama" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Hesap_kullaniciId_fkey" FOREIGN KEY ("kullaniciId") REFERENCES "Kullanici" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Kategori" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tenantId" TEXT NOT NULL,
    "kullaniciId" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "islemTipi" TEXT NOT NULL CHECK ("islemTipi" IN ('GELIR','GIDER','TRANSFER_GELEN','TRANSFER_GIDEN')),
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Kategori_kullaniciId_fkey" FOREIGN KEY ("kullaniciId") REFERENCES "Kullanici" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "HesapHareketi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tenantId" TEXT NOT NULL,
    "kullaniciId" TEXT NOT NULL,
    "hesapId" TEXT NOT NULL,
    "kategoriId" TEXT,
    "islemTipi" TEXT NOT NULL CHECK ("islemTipi" IN ('GELIR','GIDER','TRANSFER_GELEN','TRANSFER_GIDEN')),
    "tutar" DECIMAL NOT NULL,
    "aciklama" TEXT,
    "islemTarihi" DATETIME NOT NULL,
    "islemGrupId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "HesapHareketi_kullaniciId_fkey" FOREIGN KEY ("kullaniciId") REFERENCES "Kullanici" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "HesapHareketi_hesapId_fkey" FOREIGN KEY ("hesapId") REFERENCES "Hesap" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "HesapHareketi_kategoriId_fkey" FOREIGN KEY ("kategoriId") REFERENCES "Kategori" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Kullanici" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tenantId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "sifreHash" TEXT NOT NULL,
    "ad" TEXT,
    "soyad" TEXT,
    "refreshTokenVersion" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Kullanici" ("ad", "createdAt", "email", "id", "refreshTokenVersion", "sifreHash", "soyad", "tenantId", "updatedAt") SELECT "ad", "createdAt", "email", "id", "refreshTokenVersion", "sifreHash", "soyad", "tenantId", "updatedAt" FROM "Kullanici";
DROP TABLE "Kullanici";
ALTER TABLE "new_Kullanici" RENAME TO "Kullanici";
CREATE INDEX "Kullanici_tenantId_idx" ON "Kullanici"("tenantId");
CREATE UNIQUE INDEX "Kullanici_tenantId_email_key" ON "Kullanici"("tenantId", "email");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "Hesap_tenantId_kullaniciId_idx" ON "Hesap"("tenantId", "kullaniciId");

-- CreateIndex
CREATE UNIQUE INDEX "Hesap_tenantId_kullaniciId_ad_key" ON "Hesap"("tenantId", "kullaniciId", "ad");

-- CreateIndex
CREATE INDEX "Kategori_tenantId_kullaniciId_idx" ON "Kategori"("tenantId", "kullaniciId");

-- CreateIndex
CREATE UNIQUE INDEX "Kategori_tenantId_kullaniciId_ad_islemTipi_key" ON "Kategori"("tenantId", "kullaniciId", "ad", "islemTipi");

-- CreateIndex
CREATE INDEX "HesapHareketi_tenantId_kullaniciId_idx" ON "HesapHareketi"("tenantId", "kullaniciId");

-- CreateIndex
CREATE INDEX "HesapHareketi_hesapId_islemTarihi_idx" ON "HesapHareketi"("hesapId", "islemTarihi");

-- CreateIndex
CREATE INDEX "HesapHareketi_islemGrupId_idx" ON "HesapHareketi"("islemGrupId");

