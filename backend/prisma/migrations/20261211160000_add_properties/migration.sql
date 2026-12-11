CREATE TYPE "PropertyType" AS ENUM ('APARTMENT', 'HOUSE', 'LAND', 'COMMERCIAL', 'RURAL', 'OTHER');
CREATE TYPE "PropertyTransactionType" AS ENUM ('SALE', 'RENT');
CREATE TYPE "PropertyStatus" AS ENUM ('AVAILABLE', 'RESERVED', 'RENTED', 'SOLD', 'INACTIVE');

CREATE TABLE "Property" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "publicSlug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "propertyType" "PropertyType" NOT NULL,
    "transactionType" "PropertyTransactionType" NOT NULL,
    "status" "PropertyStatus" NOT NULL DEFAULT 'AVAILABLE',
    "price" INTEGER NOT NULL,
    "areaM2" DOUBLE PRECISION,
    "bedrooms" INTEGER NOT NULL DEFAULT 0,
    "bathrooms" INTEGER NOT NULL DEFAULT 0,
    "parkingSpaces" INTEGER NOT NULL DEFAULT 0,
    "description" TEXT,
    "address" TEXT,
    "neighborhood" TEXT,
    "city" TEXT,
    "state" TEXT,
    "zipCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Property_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Property_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Property_publicSlug_key" ON "Property"("publicSlug");
CREATE UNIQUE INDEX "Property_id_tenantId_key" ON "Property"("id", "tenantId");
CREATE INDEX "Property_tenantId_status_idx" ON "Property"("tenantId", "status");
CREATE INDEX "Property_tenantId_createdAt_idx" ON "Property"("tenantId", "createdAt");
CREATE INDEX "Property_tenantId_propertyType_transactionType_idx" ON "Property"("tenantId", "propertyType", "transactionType");
CREATE INDEX "Property_tenantId_city_idx" ON "Property"("tenantId", "city");
