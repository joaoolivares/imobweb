-- Phase 12: tenant-owned white-label settings.
CREATE TABLE "TenantSettings" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "displayName" TEXT,
  "logoUrl" TEXT,
  "faviconUrl" TEXT,
  "primaryColor" TEXT,
  "secondaryColor" TEXT,
  "accentColor" TEXT,
  "customDomain" TEXT,
  "socialLinks" JSONB,
  "phone" TEXT,
  "whatsapp" TEXT,
  "address" JSONB,
  "description" TEXT,
  "theme" JSONB,
  "seo" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TenantSettings_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "TenantSettings_tenantId_key" ON "TenantSettings"("tenantId");
CREATE UNIQUE INDEX "TenantSettings_customDomain_key" ON "TenantSettings"("customDomain");
CREATE INDEX "TenantSettings_customDomain_idx" ON "TenantSettings"("customDomain");
ALTER TABLE "TenantSettings" ADD CONSTRAINT "TenantSettings_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
