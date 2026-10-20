ALTER TABLE "TenantSettings"
ADD COLUMN IF NOT EXISTS "contactEmail" TEXT;

ALTER TABLE "TenantSettings"
ADD COLUMN IF NOT EXISTS "storefrontContent" JSONB;