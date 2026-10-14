ALTER TABLE "Vehicle" ADD COLUMN "viewCount" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "Vehicle_tenantId_viewCount_idx" ON "Vehicle"("tenantId", "viewCount");
