-- CreateEnum
CREATE TYPE "story_author_type" AS ENUM ('customer', 'vendor', 'platform');

-- CreateEnum
CREATE TYPE "story_link_kind" AS ENUM ('product', 'store');

-- CreateEnum
CREATE TYPE "story_moderation" AS ENUM ('pre', 'post');

-- AlterEnum
ALTER TYPE "story_status" ADD VALUE 'hidden';

-- AlterTable
ALTER TABLE "stories" ADD COLUMN     "author_type" "story_author_type" NOT NULL DEFAULT 'customer',
ADD COLUMN     "expires_at" TIMESTAMPTZ(3),
ADD COLUMN     "link_id" UUID,
ADD COLUMN     "link_kind" "story_link_kind",
ADD COLUMN     "media_duration_ms" INTEGER,
ADD COLUMN     "published_at" TIMESTAMPTZ(3),
ADD COLUMN     "view_count" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "story_settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "singleton" BOOLEAN NOT NULL DEFAULT true,
    "moderation" "story_moderation" NOT NULL,
    "visibility_hours" INTEGER NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "story_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "story_settings_singleton_key" ON "story_settings"("singleton");

-- CreateIndex
CREATE INDEX "stories_status_expires_at_idx" ON "stories"("status", "expires_at");


-- Checks Prisma cannot express: a link has both parts or none; published and expiry go together; counts and hours stay in range.
ALTER TABLE "stories" ADD CONSTRAINT "stories_link_check" CHECK (("link_kind" IS NULL) = ("link_id" IS NULL));
ALTER TABLE "stories" ADD CONSTRAINT "stories_published_check" CHECK (("published_at" IS NULL) = ("expires_at" IS NULL));

-- v1.1 review states: a reason on a rejected or hidden story; no review time while pending, one
-- once rejected or hidden; an approved story may have none (published by post-moderation).
-- Compared as text: the new enum value can't be used in the transaction that adds it.
ALTER TABLE "stories" DROP CONSTRAINT "stories_review_check";
ALTER TABLE "stories" ADD CONSTRAINT "stories_review_check"
  CHECK ((("status"::text IN ('rejected', 'hidden')) = ("rejection_reason" IS NOT NULL))
     AND ("status"::text <> 'pending' OR "reviewed_at" IS NULL)
     AND ("status"::text NOT IN ('rejected', 'hidden') OR "reviewed_at" IS NOT NULL));
ALTER TABLE "stories" ADD CONSTRAINT "stories_view_count_check" CHECK ("view_count" >= 0);
ALTER TABLE "stories" ADD CONSTRAINT "stories_media_duration_ms_check" CHECK ("media_duration_ms" IS NULL OR "media_duration_ms" > 0);
ALTER TABLE "story_settings" ADD CONSTRAINT "story_settings_visibility_hours_check" CHECK ("visibility_hours" BETWEEN 1 AND 168);

-- Stories approved before publishing was recorded: published when reviewed, for the default 24 hours.
UPDATE "stories"
SET "published_at" = COALESCE("reviewed_at", "created_at"),
    "expires_at" = COALESCE("reviewed_at", "created_at") + INTERVAL '24 hours'
WHERE "status" = 'approved';

-- Published exactly when approved or hidden after publishing.
ALTER TABLE "stories" ADD CONSTRAINT "stories_published_status_check"
  CHECK (("published_at" IS NOT NULL) = ("status"::text IN ('approved', 'hidden')));
