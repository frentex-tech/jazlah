-- Chat (CHT-API-1, #155; docs/contracts/v11-part4/chat.md §12): conversations about a feed
-- listing or buy request, their messages, and the blocks between users. New tables only.

-- CreateTable
CREATE TABLE "conversations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "context_type" TEXT NOT NULL,
    "context_id" UUID NOT NULL,
    "buyer_id" UUID NOT NULL,
    "seller_id" UUID NOT NULL,
    "last_message_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_messages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "conversation_id" UUID NOT NULL,
    "sender_id" UUID NOT NULL,
    "client_message_id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "body" TEXT,
    "media_id" UUID,
    "read_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_blocks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "blocker_id" UUID NOT NULL,
    "blocked_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_blocks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "conversations_buyer_id_last_message_at_idx" ON "conversations"("buyer_id", "last_message_at" DESC);

-- CreateIndex
CREATE INDEX "conversations_seller_id_last_message_at_idx" ON "conversations"("seller_id", "last_message_at" DESC);

-- CreateIndex
CREATE INDEX "conversations_context_idx" ON "conversations"("context_type", "context_id");

-- CreateIndex
CREATE UNIQUE INDEX "conversations_context_pair_key" ON "conversations"("context_type", "context_id", "buyer_id", "seller_id");

-- CreateIndex
CREATE INDEX "chat_messages_conversation_id_created_at_id_idx" ON "chat_messages"("conversation_id", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "chat_messages_sender_id_idx" ON "chat_messages"("sender_id");

-- CreateIndex
CREATE UNIQUE INDEX "chat_messages_client_message_key" ON "chat_messages"("conversation_id", "sender_id", "client_message_id");

-- CreateIndex
CREATE UNIQUE INDEX "chat_messages_media_id_key" ON "chat_messages"("media_id");

-- CreateIndex
CREATE INDEX "user_blocks_blocker_id_created_at_id_idx" ON "user_blocks"("blocker_id", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "user_blocks_blocked_id_idx" ON "user_blocks"("blocked_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_blocks_blocker_id_blocked_id_key" ON "user_blocks"("blocker_id", "blocked_id");

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_buyer_id_fkey" FOREIGN KEY ("buyer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_blocks" ADD CONSTRAINT "user_blocks_blocker_id_fkey" FOREIGN KEY ("blocker_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_blocks" ADD CONSTRAINT "user_blocks_blocked_id_fkey" FOREIGN KEY ("blocked_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- The two contexts chat serves (chat.md §4); text, not an enum, so a later context is one check change.
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_context_type_check" CHECK ("context_type" IN ('feed_listing', 'feed_buy_request'));

-- A conversation is between two different users.
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_participants_check" CHECK ("buyer_id" <> "seller_id");

ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_type_check" CHECK ("type" IN ('text', 'image'));

-- Text: a body and no file. Image: a file, with an optional caption.
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_content_check" CHECK (
    ("type" = 'text' AND "body" IS NOT NULL AND "media_id" IS NULL)
    OR ("type" = 'image' AND "media_id" IS NOT NULL)
);

-- 1 to 2,000 characters (chat.md §3.2); an image caption is null rather than empty.
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_body_length_check" CHECK ("body" IS NULL OR char_length("body") BETWEEN 1 AND 2000);

-- Nobody blocks themselves.
ALTER TABLE "user_blocks" ADD CONSTRAINT "user_blocks_pair_check" CHECK ("blocker_id" <> "blocked_id");

-- The unread counts: the other side's messages not read yet.
CREATE INDEX "chat_messages_unread_idx" ON "chat_messages"("conversation_id", "sender_id") WHERE "read_at" IS NULL;
