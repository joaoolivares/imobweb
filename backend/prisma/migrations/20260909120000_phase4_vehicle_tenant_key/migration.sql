-- Phase 4: enforce tenant-aware vehicle mutations.
CREATE UNIQUE INDEX "Vehicle_id_tenantId_key" ON "Vehicle"("id", "tenantId");
