-- CreateEnum
CREATE TYPE "story_status" AS ENUM ('pending', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "story_media_kind" AS ENUM ('photo', 'video');

-- CreateTable
CREATE TABLE "stories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "order_id" UUID,
    "vendor_id" UUID NOT NULL,
    "media_id" UUID NOT NULL,
    "media_kind" "story_media_kind" NOT NULL,
    "author_name" TEXT NOT NULL,
    "order_number" TEXT,
    "caption" TEXT,
    "status" "story_status" NOT NULL DEFAULT 'pending',
    "rejection_reason" TEXT,
    "reviewed_by" UUID,
    "reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "stories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stories_status_created_at_id_idx" ON "stories"("status", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "stories_user_id_created_at_id_idx" ON "stories"("user_id", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "stories_vendor_id_idx" ON "stories"("vendor_id");

-- CreateIndex
CREATE INDEX "stories_media_id_idx" ON "stories"("media_id");

-- CreateIndex
CREATE INDEX "stories_reviewed_by_idx" ON "stories"("reviewed_by");

-- CreateIndex
CREATE UNIQUE INDEX "stories_order_id_key" ON "stories"("order_id");

-- AddForeignKey
ALTER TABLE "stories" ADD CONSTRAINT "stories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stories" ADD CONSTRAINT "stories_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stories" ADD CONSTRAINT "stories_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stories" ADD CONSTRAINT "stories_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stories" ADD CONSTRAINT "stories_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- A caption is 1 to 300 characters when present (the DTO's @CharLength).
ALTER TABLE "stories" ADD CONSTRAINT "stories_caption_length_check"
  CHECK ("caption" IS NULL OR char_length("caption") BETWEEN 1 AND 300);

-- A rejection reason exactly on a rejected story; a reviewer time exactly once reviewed.
ALTER TABLE "stories" ADD CONSTRAINT "stories_review_check"
  CHECK ((("status" = 'rejected') = ("rejection_reason" IS NOT NULL))
     AND (("status" = 'pending') = ("reviewed_at" IS NULL)));
