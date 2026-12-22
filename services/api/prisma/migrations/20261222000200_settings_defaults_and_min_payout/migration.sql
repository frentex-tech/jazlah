ALTER TABLE "operations_settings"
  ALTER COLUMN "complaint_window_hours" SET DEFAULT 24;

UPDATE "operations_settings"
  SET "complaint_window_hours" = 24
  WHERE "singleton" = true AND "complaint_window_hours" = 48;

ALTER TABLE "finance_settings"
  ADD COLUMN "min_payout_halalas" INTEGER NOT NULL DEFAULT 10000;
