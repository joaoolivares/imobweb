ALTER TABLE "Lead" ADD COLUMN "propertyId" TEXT;

CREATE INDEX "Lead_tenantId_propertyId_idx" ON "Lead"("tenantId", "propertyId");

ALTER TABLE "Lead"
ADD CONSTRAINT "Lead_propertyId_tenantId_fkey"
FOREIGN KEY ("propertyId", "tenantId") REFERENCES "Property"("id", "tenantId")
ON DELETE NO ACTION ON UPDATE CASCADE;
