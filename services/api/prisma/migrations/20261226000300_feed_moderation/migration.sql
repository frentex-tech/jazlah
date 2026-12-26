-- CreateEnum
CREATE TYPE "feed_report_target" AS ENUM ('listing', 'buy_request', 'conversation');

-- CreateEnum
CREATE TYPE "feed_report_reason" AS ENUM ('offensive_content', 'fraud', 'harassment', 'other');

-- CreateEnum
CREATE TYPE "feed_report_status" AS ENUM ('open', 'in_review', 'actioned', 'dismissed');

-- CreateEnum
CREATE TYPE "feed_moderation_action" AS ENUM ('seller_approved', 'seller_rejected', 'post_removed', 'post_restored', 'report_warned', 'report_closed', 'report_dismissed', 'user_banned', 'user_unbanned', 'closed_by_cascade');

-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "feed_seller_application_id" UUID,
ADD COLUMN     "feed_user_id" UUID;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "feed_ban_reason" TEXT,
ADD COLUMN     "feed_ban_report_id" UUID,
ADD COLUMN     "feed_banned" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "feed_banned_at" TIMESTAMPTZ(3),
ADD COLUMN     "feed_banned_by" UUID;

-- CreateTable
CREATE TABLE "feed_reports" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "number" SERIAL NOT NULL,
    "reporter_id" UUID NOT NULL,
    "target_type" "feed_report_target" NOT NULL,
    "target_id" UUID NOT NULL,
    "reported_user_id" UUID NOT NULL,
    "reason" "feed_report_reason" NOT NULL,
    "note" TEXT,
    "status" "feed_report_status" NOT NULL DEFAULT 'open',
    "context_type" TEXT NOT NULL,
    "context_id" UUID NOT NULL,
    "context_title" TEXT NOT NULL,
    "closed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "feed_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feed_moderation_actions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "action" "feed_moderation_action" NOT NULL,
    "report_id" UUID,
    "subject_type" TEXT NOT NULL,
    "subject_id" UUID NOT NULL,
    "caused_by_id" UUID,
    "actor_id" UUID,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feed_moderation_actions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "feed_reports_status_created_at_id_idx" ON "feed_reports"("status", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "feed_reports_target_type_status_created_at_idx" ON "feed_reports"("target_type", "status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "feed_reports_reported_user_id_created_at_idx" ON "feed_reports"("reported_user_id", "created_at");

-- CreateIndex
CREATE INDEX "feed_reports_target_type_target_id_idx" ON "feed_reports"("target_type", "target_id");

-- CreateIndex
CREATE INDEX "feed_reports_context_type_context_id_idx" ON "feed_reports"("context_type", "context_id");

-- CreateIndex
CREATE UNIQUE INDEX "feed_reports_number_key" ON "feed_reports"("number");

-- CreateIndex
CREATE INDEX "feed_moderation_actions_report_id_created_at_idx" ON "feed_moderation_actions"("report_id", "created_at");

-- CreateIndex
CREATE INDEX "feed_moderation_actions_subject_type_subject_id_created_at_idx" ON "feed_moderation_actions"("subject_type", "subject_id", "created_at");

-- CreateIndex
CREATE INDEX "notifications_feed_seller_application_id_idx" ON "notifications"("feed_seller_application_id");

-- CreateIndex
CREATE INDEX "notifications_feed_user_id_idx" ON "notifications"("feed_user_id");

-- AddForeignKey
ALTER TABLE "feed_reports" ADD CONSTRAINT "feed_reports_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_reports" ADD CONSTRAINT "feed_reports_reported_user_id_fkey" FOREIGN KEY ("reported_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_moderation_actions" ADD CONSTRAINT "feed_moderation_actions_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "feed_reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_moderation_actions" ADD CONSTRAINT "feed_moderation_actions_caused_by_id_fkey" FOREIGN KEY ("caused_by_id") REFERENCES "feed_moderation_actions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_moderation_actions" ADD CONSTRAINT "feed_moderation_actions_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_feed_seller_application_id_fkey" FOREIGN KEY ("feed_seller_application_id") REFERENCES "feed_seller_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_feed_banned_by_fkey" FOREIGN KEY ("feed_banned_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_feed_ban_report_id_fkey" FOREIGN KEY ("feed_ban_report_id") REFERENCES "feed_reports"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateIndex
CREATE INDEX "feed_moderation_actions_caused_by_id_idx" ON "feed_moderation_actions"("caused_by_id");

-- CreateIndex
CREATE INDEX "feed_moderation_actions_actor_id_idx" ON "feed_moderation_actions"("actor_id");

-- CreateIndex
CREATE INDEX "users_feed_banned_by_idx" ON "users"("feed_banned_by");

-- CreateIndex
CREATE INDEX "users_feed_ban_report_id_idx" ON "users"("feed_ban_report_id");

-- Report numbers are shown as #<n> and start at 2001 (moderation.md §8).
ALTER SEQUENCE "feed_reports_number_seq" RESTART WITH 2001;

-- One open report per reporter and target: a second POST answers the first (§5.1).
CREATE UNIQUE INDEX "feed_reports_open_key" ON "feed_reports"("reporter_id", "target_type", "target_id") WHERE "status" IN ('open', 'in_review');

-- A note is 1-500 characters when given; closed_at is set exactly when the report is closed.
ALTER TABLE "feed_reports" ADD CONSTRAINT "feed_reports_note_check" CHECK ("note" IS NULL OR char_length("note") BETWEEN 1 AND 500);
ALTER TABLE "feed_reports" ADD CONSTRAINT "feed_reports_closed_check" CHECK (("closed_at" IS NOT NULL) = ("status" IN ('actioned', 'dismissed')));
ALTER TABLE "feed_reports" ADD CONSTRAINT "feed_reports_context_type_check" CHECK ("context_type" IN ('feed_listing', 'feed_buy_request'));

-- A report is warned once (§3.2).
CREATE UNIQUE INDEX "feed_moderation_actions_warn_key" ON "feed_moderation_actions"("report_id") WHERE "action" = 'report_warned';
-- Only a cascade close has no actor, and it always points at the step that caused it.
ALTER TABLE "feed_moderation_actions" ADD CONSTRAINT "feed_moderation_actions_actor_check" CHECK (("action" = 'closed_by_cascade') = ("actor_id" IS NULL));
ALTER TABLE "feed_moderation_actions" ADD CONSTRAINT "feed_moderation_actions_note_check" CHECK ("note" IS NULL OR char_length("note") BETWEEN 1 AND 500);

-- The ban columns are all set while banned and all null otherwise (the report is optional).
ALTER TABLE "users" ADD CONSTRAINT "users_feed_ban_check" CHECK (
  ("feed_banned" AND "feed_banned_at" IS NOT NULL AND "feed_ban_reason" IS NOT NULL)
  OR (NOT "feed_banned" AND "feed_banned_at" IS NULL AND "feed_ban_reason" IS NULL AND "feed_banned_by" IS NULL AND "feed_ban_report_id" IS NULL)
);
-- The banned-users list, newest ban first (§5.5).
CREATE INDEX "users_feed_banned_at_idx" ON "users"("feed_banned_at" DESC, "id" DESC) WHERE "feed_banned";

-- A notification has exactly one target, now including the moderation ones (§8); the feed
-- home target is always the recipient.
ALTER TABLE "notifications" DROP CONSTRAINT "notifications_one_target_check";
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_one_target_check" CHECK (
  num_nonnulls("order_id", "charity_sacrifice_id", "campaign_id", "occasion_request_id", "feed_listing_id", "feed_buy_request_id", "feed_seller_application_id", "feed_user_id") = 1
);
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_feed_user_id_check" CHECK ("feed_user_id" IS NULL OR "feed_user_id" = "user_id");
