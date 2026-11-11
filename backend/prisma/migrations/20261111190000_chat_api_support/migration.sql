ALTER TABLE "ChatConversation"
    ADD COLUMN "processingMessageId" TEXT,
    ADD COLUMN "processingStartedAt" TIMESTAMP(3);

ALTER TABLE "ChatMessage"
    ADD COLUMN "clientMessageId" TEXT,
    ADD COLUMN "replyToMessageId" TEXT;

CREATE UNIQUE INDEX "ChatMessage_tenantId_conversationId_clientMessageId_key"
    ON "ChatMessage"("tenantId", "conversationId", "clientMessageId");
CREATE INDEX "ChatMessage_tenantId_conversationId_replyToMessageId_idx"
    ON "ChatMessage"("tenantId", "conversationId", "replyToMessageId");

CREATE TABLE "ChatRateLimitBucket" (
    "tenantId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "windowStart" TIMESTAMP(3) NOT NULL,
    "requestCount" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChatRateLimitBucket_pkey" PRIMARY KEY ("tenantId", "key"),
    CONSTRAINT "ChatRateLimitBucket_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
