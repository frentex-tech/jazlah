-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "adha_cancel_hours_before" INTEGER;

-- Backfill (QA ADH-F4): the Adha orders already placed keep the deadline they show today,
-- the season's current cancel_until_hours_before (one season row at most).
UPDATE "orders"
SET "adha_cancel_hours_before" = (SELECT "cancel_until_hours_before" FROM "adha_seasons" LIMIT 1)
WHERE "adha_slot_id" IS NOT NULL AND "adha_cancel_hours_before" IS NULL;
