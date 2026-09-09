-- Phase 8: campaigns, campaign vehicles and future page-builder blocks.
CREATE TYPE "CampaignStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE "CampaignBlockType" AS ENUM ('HERO', 'TEXT', 'VEHICLES', 'GRID', 'BANNER', 'CTA', 'CONTACT', 'MAP', 'FOOTER');

ALTER TABLE "Campaign" RENAME COLUMN "startDate" TO "startAt";
ALTER TABLE "Campaign" RENAME COLUMN "endDate" TO "endAt";
ALTER TABLE "Campaign" ADD COLUMN "slug" TEXT;
ALTER TABLE "Campaign" ADD COLUMN "status" "CampaignStatus" NOT NULL DEFAULT 'DRAFT';
ALTER TABLE "Campaign" ADD COLUMN "coverImage" TEXT;
UPDATE "Campaign"
SET "slug" = COALESCE(NULLIF(trim(both '-' from regexp_replace(lower("name"), '[^a-z0-9]+', '-', 'g')), ''), 'campaign') || '-' || substring("id" from 1 for 8),
    "status" = CASE WHEN "isActive" THEN 'PUBLISHED'::"CampaignStatus" ELSE 'ARCHIVED'::"CampaignStatus" END;
ALTER TABLE "Campaign" ALTER COLUMN "slug" SET NOT NULL;
ALTER TABLE "Campaign" DROP COLUMN "isActive";

CREATE UNIQUE INDEX "Campaign_slug_key" ON "Campaign"("slug");
CREATE UNIQUE INDEX "Campaign_id_tenantId_key" ON "Campaign"("id", "tenantId");
DROP INDEX IF EXISTS "Campaign_tenantId_isActive_idx";
DROP INDEX IF EXISTS "Campaign_tenantId_startDate_endDate_idx";
CREATE INDEX "Campaign_tenantId_status_idx" ON "Campaign"("tenantId", "status");
CREATE INDEX "Campaign_tenantId_startAt_endAt_idx" ON "Campaign"("tenantId", "startAt", "endAt");

CREATE TABLE "CampaignVehicle" (
  "campaignId" TEXT NOT NULL,
  "vehicleId" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  CONSTRAINT "CampaignVehicle_pkey" PRIMARY KEY ("campaignId", "vehicleId")
);
CREATE INDEX "CampaignVehicle_tenantId_campaignId_idx" ON "CampaignVehicle"("tenantId", "campaignId");
CREATE INDEX "CampaignVehicle_tenantId_vehicleId_idx" ON "CampaignVehicle"("tenantId", "vehicleId");
ALTER TABLE "CampaignVehicle" ADD CONSTRAINT "CampaignVehicle_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CampaignVehicle" ADD CONSTRAINT "CampaignVehicle_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "CampaignBlock" (
  "id" TEXT NOT NULL,
  "campaignId" TEXT NOT NULL,
  "type" "CampaignBlockType" NOT NULL,
  "position" INTEGER NOT NULL DEFAULT 0,
  "config" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CampaignBlock_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CampaignBlock_campaignId_position_idx" ON "CampaignBlock"("campaignId", "position");
ALTER TABLE "CampaignBlock" ADD CONSTRAINT "CampaignBlock_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
