-- Phase 5: move vehicle media metadata to a dedicated model.
DELETE FROM "Media" WHERE "vehicleId" IS NULL;
ALTER TABLE "Media" RENAME TO "VehicleMedia";
ALTER TABLE "VehicleMedia" ADD COLUMN "storageKey" TEXT;
ALTER TABLE "VehicleMedia" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "VehicleMedia" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
UPDATE "VehicleMedia" SET "storageKey" = 'legacy/' || "id" WHERE "storageKey" IS NULL;
ALTER TABLE "VehicleMedia" ALTER COLUMN "storageKey" SET NOT NULL;
ALTER TABLE "VehicleMedia" ALTER COLUMN "vehicleId" SET NOT NULL;

CREATE TYPE "MediaType_new" AS ENUM ('FRONT', 'REAR', 'SIDE', 'INTERIOR', 'DASHBOARD', 'ENGINE', 'DOCUMENT', 'OTHER');
ALTER TABLE "VehicleMedia" ALTER COLUMN "type" TYPE "MediaType_new" USING (
  CASE "type"::text
    WHEN 'IMAGE' THEN 'OTHER'
    WHEN 'VIDEO' THEN 'OTHER'
    WHEN 'DOCUMENT' THEN 'DOCUMENT'
    ELSE 'OTHER'
  END
)::"MediaType_new";
DROP TYPE "MediaType";
ALTER TYPE "MediaType_new" RENAME TO "MediaType";

CREATE UNIQUE INDEX "VehicleMedia_id_tenantId_key" ON "VehicleMedia"("id", "tenantId");
CREATE INDEX "VehicleMedia_tenantId_vehicleId_position_idx" ON "VehicleMedia"("tenantId", "vehicleId", "position");
