-- Phase 7: public vehicle identifiers.
ALTER TABLE "Vehicle" ADD COLUMN "publicSlug" TEXT;
UPDATE "Vehicle"
SET "publicSlug" = COALESCE(
  NULLIF(trim(both '-' from regexp_replace(lower("brand" || '-' || "model"), '[^a-z0-9]+', '-', 'g')), ''),
  'vehicle'
) || '-' || substring("id" from 1 for 8)
WHERE "publicSlug" IS NULL;
ALTER TABLE "Vehicle" ALTER COLUMN "publicSlug" SET NOT NULL;
CREATE UNIQUE INDEX "Vehicle_publicSlug_key" ON "Vehicle"("publicSlug");
CREATE INDEX "Vehicle_publicSlug_status_idx" ON "Vehicle"("publicSlug", "status");
