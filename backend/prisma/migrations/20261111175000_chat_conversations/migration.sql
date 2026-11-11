CREATE TYPE "ChatConversationStatus" AS ENUM ('ACTIVE', 'TRANSFERRED', 'FINISHED');
CREATE TYPE "ChatMessageAuthor" AS ENUM ('CLIENT', 'AGENT', 'SELLER', 'SYSTEM');

CREATE UNIQUE INDEX "Lead_id_tenantId_key" ON "Lead"("id", "tenantId");

CREATE TABLE "ChatConversation" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "leadId" TEXT,
    "sessionIdHash" TEXT NOT NULL,
    "status" "ChatConversationStatus" NOT NULL DEFAULT 'ACTIVE',
    "summary" TEXT,
    "assignedUserId" TEXT,
    "transferredAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChatConversation_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ChatConversation_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ChatConversation_leadId_tenantId_fkey" FOREIGN KEY ("leadId", "tenantId") REFERENCES "Lead"("id", "tenantId") ON DELETE NO ACTION ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "ChatConversation_id_tenantId_key" ON "ChatConversation"("id", "tenantId");

CREATE TABLE "ChatMessage" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "author" "ChatMessageAuthor" NOT NULL,
    "content" TEXT NOT NULL,
    "metadata" JSONB,
    "provider" TEXT,
    "providerResponseId" TEXT,
    "promptTokens" INTEGER,
    "completionTokens" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChatMessage_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ChatMessage_conversationId_tenantId_fkey" FOREIGN KEY ("conversationId", "tenantId") REFERENCES "ChatConversation"("id", "tenantId") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "ChatConversation_tenantId_sessionIdHash_key" ON "ChatConversation"("tenantId", "sessionIdHash");
CREATE INDEX "ChatConversation_tenantId_status_updatedAt_idx" ON "ChatConversation"("tenantId", "status", "updatedAt");
CREATE INDEX "ChatConversation_tenantId_leadId_createdAt_idx" ON "ChatConversation"("tenantId", "leadId", "createdAt");
CREATE INDEX "ChatMessage_tenantId_conversationId_createdAt_idx" ON "ChatMessage"("tenantId", "conversationId", "createdAt");
