ALTER TABLE "ChatMessage"
    ADD COLUMN "authorUserId" TEXT;

ALTER TABLE "ChatMessage"
    ADD CONSTRAINT "ChatMessage_authorUserId_fkey"
    FOREIGN KEY ("authorUserId") REFERENCES "User"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "ChatMessage_authorUserId_idx" ON "ChatMessage"("authorUserId");
