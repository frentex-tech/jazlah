-- VIS-API-1 (#166): farm visits. Additive only (docs/contracts/v11-part5/visits.md §9).

-- The vendor's visit settings (§3.5, §8): the admin's switch, the fee, the fee credit and the farm.
ALTER TABLE "vendors"
  ADD COLUMN "visits_enabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "visit_fee_halalas" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "fee_credit_available" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "farm_latitude" DOUBLE PRECISION,
  ADD COLUMN "farm_longitude" DOUBLE PRECISION,
  ADD COLUMN "farm_address" TEXT;
ALTER TABLE "vendors" ADD CONSTRAINT "vendors_visit_fee_check" CHECK ("visit_fee_halalas" BETWEEN 0 AND 100000);
ALTER TABLE "vendors" ADD CONSTRAINT "vendors_farm_check" CHECK (
  ("farm_latitude" IS NULL AND "farm_longitude" IS NULL AND "farm_address" IS NULL)
  OR ("farm_latitude" BETWEEN 16 AND 33 AND "farm_longitude" BETWEEN 34 AND 56
      AND ("farm_address" IS NULL OR char_length("farm_address") BETWEEN 2 AND 200))
);

-- The admin's visit settings, one row (§8).
CREATE TABLE "visit_settings" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "singleton" BOOLEAN NOT NULL DEFAULT true,
  "default_slots" JSONB NOT NULL,
  "max_visitors_per_booking" INTEGER NOT NULL,
  "booking_horizon_days" INTEGER NOT NULL,
  "min_lead_minutes" INTEGER NOT NULL,
  "deposit_pay_hours" INTEGER NOT NULL,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "visit_settings_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "visit_settings_singleton_check" CHECK ("singleton"),
  CONSTRAINT "visit_settings_default_slots_check" CHECK (jsonb_typeof("default_slots") = 'object'),
  CONSTRAINT "visit_settings_max_visitors_check" CHECK ("max_visitors_per_booking" BETWEEN 1 AND 50),
  CONSTRAINT "visit_settings_horizon_check" CHECK ("booking_horizon_days" BETWEEN 1 AND 90),
  CONSTRAINT "visit_settings_lead_check" CHECK ("min_lead_minutes" BETWEEN 0 AND 1440),
  CONSTRAINT "visit_settings_deposit_hours_check" CHECK ("deposit_pay_hours" BETWEEN 1 AND 168)
);
CREATE UNIQUE INDEX "visit_settings_singleton_key" ON "visit_settings"("singleton");
INSERT INTO "visit_settings" ("default_slots", "max_visitors_per_booking", "booking_horizon_days", "min_lead_minutes", "deposit_pay_hours", "updated_at")
VALUES (
  '{
    "sun": [{"start": "09:00", "end": "12:00", "capacity": 20}, {"start": "16:00", "end": "19:00", "capacity": 20}],
    "mon": [{"start": "09:00", "end": "12:00", "capacity": 20}, {"start": "16:00", "end": "19:00", "capacity": 20}],
    "tue": [{"start": "09:00", "end": "12:00", "capacity": 20}, {"start": "16:00", "end": "19:00", "capacity": 20}],
    "wed": [{"start": "09:00", "end": "12:00", "capacity": 20}, {"start": "16:00", "end": "19:00", "capacity": 20}],
    "thu": [{"start": "09:00", "end": "12:00", "capacity": 20}, {"start": "16:00", "end": "19:00", "capacity": 20}],
    "fri": [{"start": "16:00", "end": "19:00", "capacity": 20}],
    "sat": [{"start": "09:00", "end": "12:00", "capacity": 20}, {"start": "16:00", "end": "19:00", "capacity": 20}]
  }'::jsonb,
  10, 30, 60, 48, now()
);

-- A vendor's weekday or date override of the default slots (D3).
CREATE TABLE "vendor_visit_overrides" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "vendor_id" UUID NOT NULL,
  "weekday" TEXT,
  "date" DATE,
  "closed" BOOLEAN NOT NULL,
  "slots" JSONB NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "vendor_visit_overrides_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "vendor_visit_overrides_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "vendor_visit_overrides_scope_check" CHECK (num_nonnulls("weekday", "date") = 1),
  CONSTRAINT "vendor_visit_overrides_weekday_check" CHECK ("weekday" IS NULL OR "weekday" IN ('sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat')),
  CONSTRAINT "vendor_visit_overrides_slots_check" CHECK (jsonb_typeof("slots") = 'array' AND (NOT "closed" OR "slots" = '[]'::jsonb))
);
CREATE UNIQUE INDEX "vendor_visit_overrides_vendor_id_weekday_key" ON "vendor_visit_overrides"("vendor_id", "weekday");
CREATE UNIQUE INDEX "vendor_visit_overrides_vendor_id_date_key" ON "vendor_visit_overrides"("vendor_id", "date");

-- A customer's visit booking (§2, §3.4).
CREATE TABLE "visit_bookings" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "vendor_id" UUID NOT NULL,
  "date" DATE NOT NULL,
  "start_minute" INTEGER NOT NULL,
  "end_minute" INTEGER NOT NULL,
  "starts_at" TIMESTAMPTZ(3) NOT NULL,
  "ends_at" TIMESTAMPTZ(3) NOT NULL,
  "visitors" INTEGER NOT NULL,
  "status" TEXT NOT NULL,
  "fee_halalas" INTEGER NOT NULL,
  "fee_credit_available" BOOLEAN NOT NULL,
  "fee_paid_with" TEXT,
  "fee_paid_at" TIMESTAMPTZ(3),
  "payment_expires_at" TIMESTAMPTZ(3),
  "booked_at" TIMESTAMPTZ(3),
  "checked_in_at" TIMESTAMPTZ(3),
  "completed_at" TIMESTAMPTZ(3),
  "cancelled_at" TIMESTAMPTZ(3),
  "no_show_at" TIMESTAMPTZ(3),
  "cancelled_by" TEXT,
  "cancel_reason" TEXT,
  "refund_halalas" INTEGER,
  "refund_status" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "visit_bookings_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "visit_bookings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "visit_bookings_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "visit_bookings_minutes_check" CHECK ("start_minute" >= 0 AND "end_minute" <= 1440 AND "start_minute" < "end_minute"),
  CONSTRAINT "visit_bookings_visitors_check" CHECK ("visitors" >= 1),
  CONSTRAINT "visit_bookings_status_check" CHECK ("status" IN ('pending_payment', 'booked', 'checked_in', 'completed', 'cancelled', 'no_show', 'expired')),
  CONSTRAINT "visit_bookings_fee_check" CHECK ("fee_halalas" >= 0),
  CONSTRAINT "visit_bookings_paid_with_check" CHECK ("fee_paid_with" IS NULL OR "fee_paid_with" IN ('mada', 'card', 'wallet')),
  CONSTRAINT "visit_bookings_cancelled_by_check" CHECK ("cancelled_by" IS NULL OR "cancelled_by" IN ('customer', 'vendor')),
  CONSTRAINT "visit_bookings_refund_check" CHECK ("refund_halalas" IS NULL OR "refund_halalas" >= 0),
  CONSTRAINT "visit_bookings_refund_status_check" CHECK ("refund_status" IS NULL OR "refund_status" IN ('pending', 'refunded'))
);
-- One active booking per customer per vendor slot (D9).
CREATE UNIQUE INDEX "visit_bookings_active_slot_key" ON "visit_bookings"("user_id", "vendor_id", "date", "start_minute")
  WHERE "status" IN ('pending_payment', 'booked', 'checked_in');
CREATE INDEX "visit_bookings_vendor_id_starts_at_idx" ON "visit_bookings"("vendor_id", "starts_at", "id");
CREATE INDEX "visit_bookings_user_id_starts_at_idx" ON "visit_bookings"("user_id", "starts_at" DESC, "id" DESC);
CREATE INDEX "visit_bookings_status_starts_at_idx" ON "visit_bookings"("status", "starts_at");
CREATE INDEX "visit_bookings_status_payment_expires_at_idx" ON "visit_bookings"("status", "payment_expires_at");

-- The seat counter per vendor slot (§5.2, §3.6).
CREATE TABLE "visit_slot_loads" (
  "vendor_id" UUID NOT NULL,
  "date" DATE NOT NULL,
  "start_minute" INTEGER NOT NULL,
  "visitors_booked" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "visit_slot_loads_pkey" PRIMARY KEY ("vendor_id", "date", "start_minute"),
  CONSTRAINT "visit_slot_loads_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "visit_slot_loads_booked_check" CHECK ("visitors_booked" >= 0)
);

-- A visit fee is a payment whose target is a booking (D10).
ALTER TABLE "payments" ADD COLUMN "visit_booking_id" UUID;
ALTER TABLE "payments" ADD CONSTRAINT "payments_visit_booking_id_fkey" FOREIGN KEY ("visit_booking_id") REFERENCES "visit_bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payments" DROP CONSTRAINT "payments_one_target_check";
ALTER TABLE "payments" ADD CONSTRAINT "payments_one_target_check" CHECK (num_nonnulls("order_id", "charity_contribution_id", "visit_booking_id") = 1);
CREATE INDEX "payments_visit_booking_id_idx" ON "payments"("visit_booking_id");

-- Route `visit` (§7.1). No foreign key, as for occasion requests: bookings are never deleted.
ALTER TABLE "notifications" ADD COLUMN "visit_booking_id" UUID;
ALTER TABLE "notifications" DROP CONSTRAINT "notifications_one_target_check";
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_one_target_check" CHECK (
  num_nonnulls("order_id", "charity_sacrifice_id", "campaign_id", "occasion_request_id", "feed_listing_id", "feed_buy_request_id", "feed_seller_application_id", "feed_user_id", "visit_booking_id") = 1
);
CREATE INDEX "notifications_visit_booking_id_idx" ON "notifications"("visit_booking_id");

-- Wallet fee payments and refunds (§4.1, §4.2).
ALTER TYPE "wallet_transaction_kind" ADD VALUE 'visit_payment';
ALTER TYPE "wallet_transaction_kind" ADD VALUE 'visit_refund';
