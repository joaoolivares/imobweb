-- Phase 10: tenant marketplace connections and vehicle publications.
CREATE TYPE "Marketplace" AS ENUM ('WEBMOTORS', 'SOCARRAO');
CREATE TYPE "MarketplaceConnectionStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'ERROR');
CREATE TYPE "MarketplacePublicationStatus" AS ENUM ('PENDING', 'PUBLISHED', 'FAILED', 'REMOVED', 'SYNCING');

CREATE TABLE "MarketplaceConnection" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "marketplace" "Marketplace" NOT NULL,
  "status" "MarketplaceConnectionStatus" NOT NULL DEFAULT 'INACTIVE',
  "credentials" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MarketplaceConnection_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MarketplaceConnection_tenantId_marketplace_key" ON "MarketplaceConnection"("tenantId", "marketplace");
CREATE UNIQUE INDEX "MarketplaceConnection_id_tenantId_key" ON "MarketplaceConnection"("id", "tenantId");
CREATE INDEX "MarketplaceConnection_tenantId_status_idx" ON "MarketplaceConnection"("tenantId", "status");
ALTER TABLE "MarketplaceConnection" ADD CONSTRAINT "MarketplaceConnection_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "MarketplacePublication" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "vehicleId" TEXT NOT NULL,
  "marketplace" "Marketplace" NOT NULL,
  "externalId" TEXT,
  "status" "MarketplacePublicationStatus" NOT NULL DEFAULT 'PENDING',
  "lastSyncAt" TIMESTAMP(3),
  "errorMessage" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MarketplacePublication_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MarketplacePublication_tenantId_vehicleId_marketplace_key" ON "MarketplacePublication"("tenantId", "vehicleId", "marketplace");
CREATE UNIQUE INDEX "MarketplacePublication_id_tenantId_key" ON "MarketplacePublication"("id", "tenantId");
CREATE INDEX "MarketplacePublication_tenantId_marketplace_status_idx" ON "MarketplacePublication"("tenantId", "marketplace", "status");
ALTER TABLE "MarketplacePublication" ADD CONSTRAINT "MarketplacePublication_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MarketplacePublication" ADD CONSTRAINT "MarketplacePublication_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
