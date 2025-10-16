-- CreateTable
CREATE TABLE "Kullanici" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tenantId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "sifreHash" TEXT NOT NULL,
    "ad" TEXT,
    "soyad" TEXT,
    "refreshTokenVersion" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "Kullanici_tenantId_email_key" ON "Kullanici"("tenantId", "email");
CREATE INDEX "Kullanici_tenantId_idx" ON "Kullanici"("tenantId");
