-- Recreate LeadStatus with the new pipeline stages, mapping existing values
CREATE TYPE "LeadStatus_new" AS ENUM ('NEW', 'FIRST_CONTACT', 'NEGOTIATING', 'VISIT_SCHEDULED', 'PROPOSAL_SENT', 'WON', 'LOST');

ALTER TABLE "Lead" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Lead" ALTER COLUMN "status" TYPE "LeadStatus_new" USING (
  CASE "status"::text
    WHEN 'CONTACTED' THEN 'FIRST_CONTACT'
    WHEN 'QUALIFIED' THEN 'NEGOTIATING'
    WHEN 'PROPOSAL' THEN 'PROPOSAL_SENT'
    ELSE "status"::text
  END
)::"LeadStatus_new";
ALTER TABLE "Lead" ALTER COLUMN "status" SET DEFAULT 'NEW';

DROP TYPE "LeadStatus";
ALTER TYPE "LeadStatus_new" RENAME TO "LeadStatus";

-- CreateEnum
CREATE TYPE "LeadActivityType" AS ENUM ('STATUS_CHANGE', 'NOTE');

-- AlterTable
ALTER TABLE "Lead"
  ADD COLUMN "position" DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN "visitAt" TIMESTAMP(3),
  ADD COLUMN "proposalAmount" INTEGER,
  ADD COLUMN "lostReason" TEXT,
  ADD COLUMN "statusChangedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Initial ordering inside each column: newest first
UPDATE "Lead" l SET "position" = r.rn
FROM (
  SELECT "id", ROW_NUMBER() OVER (PARTITION BY "tenantId", "status" ORDER BY "createdAt" DESC) AS rn
  FROM "Lead"
) r
WHERE l."id" = r."id";

UPDATE "Lead" SET "statusChangedAt" = "updatedAt";

-- CreateTable
CREATE TABLE "LeadActivity" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT,
    "type" "LeadActivityType" NOT NULL,
    "fromStatus" "LeadStatus",
    "toStatus" "LeadStatus",
    "content" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeadActivity_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "LeadActivity_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Lead_tenantId_status_position_idx" ON "Lead"("tenantId", "status", "position");
CREATE INDEX "LeadActivity_leadId_createdAt_idx" ON "LeadActivity"("leadId", "createdAt");
CREATE INDEX "LeadActivity_tenantId_createdAt_idx" ON "LeadActivity"("tenantId", "createdAt");
