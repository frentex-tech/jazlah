-- A recipient no longer reachable when their batch went out (blocked, deleted, made staff,
-- an App Review account) is skipped as `unreachable`, apart from a withdrawn consent.
ALTER TABLE "campaign_recipients" DROP CONSTRAINT "campaign_recipients_skip_reason_check";
ALTER TABLE "campaign_recipients" ADD CONSTRAINT "campaign_recipients_skip_reason_check" CHECK (
  ("status" = 'skipped') = ("skip_reason" IS NOT NULL)
  AND ("skip_reason" IS NULL OR "skip_reason" IN ('daily_cap', 'no_consent', 'unreachable')));
