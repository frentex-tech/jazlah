-- AlterTable
ALTER TABLE "campaign_recipients" ADD COLUMN     "skip_reason" TEXT;

-- Every recipient skipped so far was skipped by the one-campaign-a-day cap.
UPDATE "campaign_recipients" SET "skip_reason" = 'daily_cap' WHERE "status" = 'skipped';

-- A skipped recipient has its reason; no other recipient has one.
ALTER TABLE "campaign_recipients" ADD CONSTRAINT "campaign_recipients_skip_reason_check" CHECK (
  ("status" = 'skipped') = ("skip_reason" IS NOT NULL)
  AND ("skip_reason" IS NULL OR "skip_reason" IN ('daily_cap', 'no_consent')));
