-- Phase 9: QR codes for public vehicles and published campaigns.
CREATE TYPE "QrCodeTarget" AS ENUM ('VEHICLE', 'CAMPAIGN');
ALTER TABLE "QrCode" ALTER COLUMN "vehicleId" DROP NOT NULL;
ALTER TABLE "QrCode" ADD COLUMN "campaignId" TEXT;
ALTER TABLE "QrCode" ADD COLUMN "targetType" "QrCodeTarget" NOT NULL DEFAULT 'VEHICLE';
ALTER TABLE "QrCode" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
CREATE UNIQUE INDEX "QrCode_campaignId_key" ON "QrCode"("campaignId");
ALTER TABLE "QrCode" ADD CONSTRAINT "QrCode_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
