-- Phase 6: persist reviewable AI suggestions without changing vehicle data automatically.
CREATE TYPE "AiSuggestionKind" AS ENUM ('IMAGE_ANALYSIS', 'DESCRIPTION');
CREATE TYPE "AiSuggestionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

CREATE TABLE "VehicleAiSuggestion" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "vehicleId" TEXT NOT NULL,
  "kind" "AiSuggestionKind" NOT NULL,
  "status" "AiSuggestionStatus" NOT NULL DEFAULT 'PENDING',
  "result" JSONB NOT NULL,
  "provider" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3),
  CONSTRAINT "VehicleAiSuggestion_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "VehicleAiSuggestion_tenantId_vehicleId_status_idx"
  ON "VehicleAiSuggestion"("tenantId", "vehicleId", "status");
CREATE UNIQUE INDEX "VehicleAiSuggestion_id_tenantId_key"
  ON "VehicleAiSuggestion"("id", "tenantId");
ALTER TABLE "VehicleAiSuggestion"
  ADD CONSTRAINT "VehicleAiSuggestion_tenantId_fkey"
  FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "VehicleAiSuggestion"
  ADD CONSTRAINT "VehicleAiSuggestion_vehicleId_fkey"
  FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;