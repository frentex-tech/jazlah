-- OCC-API-1 (#121): occasion requests (docs/contracts/v11-part3/occasions.md §8). Additive: new tables,
-- nullable or defaulted columns; orders_total_check is widened by the service fee (every existing row has 0).

-- CreateEnum
CREATE TYPE "occasion_request_status" AS ENUM ('needs_quote', 'quoted', 'accepted', 'deposit_paid', 'scheduled', 'fulfilled', 'cancelled', 'expired');

-- CreateEnum
CREATE TYPE "occasion_review_reason" AS ENUM ('carcasses', 'amount', 'notes', 'change_request');

-- CreateEnum
CREATE TYPE "occasion_cancelled_by" AS ENUM ('customer', 'admin', 'system');

-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "occasion_request_id" UUID;

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "occasion_request_id" UUID,
ADD COLUMN     "service_fee_halalas" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "occasion_types" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "description_ar" TEXT NOT NULL,
    "description_en" TEXT NOT NULL,
    "image_url" TEXT,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "occasion_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "occasion_settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "singleton" BOOLEAN NOT NULL DEFAULT true,
    "deposit_pct" INTEGER NOT NULL,
    "review_threshold_carcasses" INTEGER NOT NULL,
    "review_threshold_halalas" BIGINT NOT NULL,
    "balance_due_days_before" INTEGER NOT NULL,
    "quote_validity_hours" INTEGER NOT NULL,
    "carcasses_per_day" INTEGER NOT NULL,
    "arrival_windows" JSONB NOT NULL,
    "product_ids" UUID[],
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "occasion_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "occasion_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "number" SERIAL NOT NULL,
    "user_id" UUID NOT NULL,
    "type_id" UUID NOT NULL,
    "status" "occasion_request_status" NOT NULL,
    "host_name" TEXT NOT NULL,
    "guest_count" INTEGER,
    "event_date" DATE NOT NULL,
    "window_start" TEXT NOT NULL,
    "window_end" TEXT NOT NULL,
    "fulfilment" TEXT NOT NULL,
    "address_snapshot" JSONB,
    "saved_address_id" UUID,
    "location_note" TEXT,
    "notes" TEXT,
    "estimate_halalas" BIGINT NOT NULL,
    "quoted_halalas" BIGINT,
    "carcass_unit_halalas" INTEGER,
    "services_halalas" INTEGER NOT NULL DEFAULT 0,
    "delivery_halalas" INTEGER NOT NULL DEFAULT 0,
    "quote_note" TEXT,
    "quoted_at" TIMESTAMPTZ(3),
    "quoted_by" UUID,
    "quote_expires_at" TIMESTAMPTZ(3),
    "deposit_pct" INTEGER,
    "review_reason" "occasion_review_reason",
    "change_request_note" TEXT,
    "order_id" UUID,
    "cancelled_by" "occasion_cancelled_by",
    "cancel_reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "occasion_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "occasion_request_lines" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "request_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "product_id" UUID NOT NULL,
    "size_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "cutting_style_id" UUID,
    "packaging" TEXT,
    "exclusion_item_ids" UUID[],
    "cook_dish_id" UUID,
    "estimate_unit_halalas" INTEGER NOT NULL,
    "unit_halalas" INTEGER NOT NULL,
    "cook_extra_halalas" INTEGER NOT NULL DEFAULT 0,
    "snapshot" JSONB NOT NULL,

    CONSTRAINT "occasion_request_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "occasion_request_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "request_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "actor_type" TEXT NOT NULL,
    "actor_id" UUID,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "occasion_request_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "occasion_day_bookings" (
    "date" DATE NOT NULL,
    "carcasses" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "occasion_day_bookings_pkey" PRIMARY KEY ("date")
);

-- CreateIndex
CREATE UNIQUE INDEX "occasion_types_code_key" ON "occasion_types"("code");

-- CreateIndex
CREATE UNIQUE INDEX "occasion_settings_singleton_key" ON "occasion_settings"("singleton");

-- CreateIndex
CREATE INDEX "occasion_requests_status_created_at_id_idx" ON "occasion_requests"("status", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "occasion_requests_created_at_id_idx" ON "occasion_requests"("created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "occasion_requests_user_id_created_at_id_idx" ON "occasion_requests"("user_id", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "occasion_requests_event_date_idx" ON "occasion_requests"("event_date");

-- CreateIndex
CREATE INDEX "occasion_requests_type_id_idx" ON "occasion_requests"("type_id");

-- CreateIndex
CREATE INDEX "occasion_requests_quoted_by_idx" ON "occasion_requests"("quoted_by");

-- CreateIndex
CREATE UNIQUE INDEX "occasion_requests_number_key" ON "occasion_requests"("number");

-- CreateIndex
CREATE UNIQUE INDEX "occasion_requests_order_id_key" ON "occasion_requests"("order_id");

-- CreateIndex
CREATE UNIQUE INDEX "occasion_request_lines_request_id_position_key" ON "occasion_request_lines"("request_id", "position");

-- CreateIndex
CREATE INDEX "occasion_request_events_request_id_created_at_idx" ON "occasion_request_events"("request_id", "created_at");

-- CreateIndex
CREATE INDEX "notifications_occasion_request_id_idx" ON "notifications"("occasion_request_id");

-- CreateIndex
CREATE UNIQUE INDEX "orders_occasion_request_id_key" ON "orders"("occasion_request_id");

-- AddForeignKey
ALTER TABLE "occasion_requests" ADD CONSTRAINT "occasion_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "occasion_requests" ADD CONSTRAINT "occasion_requests_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "occasion_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "occasion_requests" ADD CONSTRAINT "occasion_requests_quoted_by_fkey" FOREIGN KEY ("quoted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "occasion_requests" ADD CONSTRAINT "occasion_requests_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_occasion_request_id_fkey" FOREIGN KEY ("occasion_request_id") REFERENCES "occasion_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "occasion_request_lines" ADD CONSTRAINT "occasion_request_lines_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "occasion_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "occasion_request_events" ADD CONSTRAINT "occasion_request_events_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "occasion_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Numbers start at OC-1001.
ALTER SEQUENCE "occasion_requests_number_seq" RESTART WITH 1001;

ALTER TABLE "occasion_settings"
  ADD CONSTRAINT "occasion_settings_ranges_check" CHECK (
    "deposit_pct" BETWEEN 1 AND 100
    AND "review_threshold_carcasses" BETWEEN 1 AND 100
    AND "review_threshold_halalas" BETWEEN 0 AND 100000000
    AND "balance_due_days_before" BETWEEN 0 AND 30
    AND "quote_validity_hours" BETWEEN 1 AND 168
    AND "carcasses_per_day" BETWEEN 1 AND 1000
  );

ALTER TABLE "occasion_requests"
  ADD CONSTRAINT "occasion_requests_amounts_check" CHECK (
    "estimate_halalas" >= 0
    AND ("quoted_halalas" IS NULL OR "quoted_halalas" >= 1)
    AND ("carcass_unit_halalas" IS NULL OR "carcass_unit_halalas" >= 1)
    AND "services_halalas" >= 0
    AND "delivery_halalas" >= 0
  ),
  ADD CONSTRAINT "occasion_requests_deposit_pct_check" CHECK ("deposit_pct" IS NULL OR "deposit_pct" BETWEEN 1 AND 100),
  ADD CONSTRAINT "occasion_requests_window_check" CHECK ("window_start" < "window_end"),
  ADD CONSTRAINT "occasion_requests_fulfilment_check" CHECK (
    ("fulfilment" = 'delivery' AND "address_snapshot" IS NOT NULL)
    OR ("fulfilment" = 'pickup' AND "address_snapshot" IS NULL)
  ),
  ADD CONSTRAINT "occasion_requests_quote_check" CHECK (
    ("quoted_halalas" IS NULL) = ("quote_expires_at" IS NULL)
    AND ("quoted_halalas" IS NULL) = ("quoted_at" IS NULL)
  );

ALTER TABLE "occasion_request_lines"
  ADD CONSTRAINT "occasion_request_lines_amounts_check" CHECK (
    "quantity" > 0 AND "estimate_unit_halalas" >= 0 AND "unit_halalas" >= 0 AND "cook_extra_halalas" >= 0
  );

ALTER TABLE "occasion_day_bookings"
  ADD CONSTRAINT "occasion_day_bookings_carcasses_check" CHECK ("carcasses" >= 0);

ALTER TABLE "orders" ADD CONSTRAINT "orders_service_fee_check" CHECK ("service_fee_halalas" >= 0);
ALTER TABLE "orders" DROP CONSTRAINT "orders_total_check";
ALTER TABLE "orders" ADD CONSTRAINT "orders_total_check" CHECK (
  "total_halalas" = "subtotal_halalas" - "discount_halalas" - "points_discount_halalas" + "delivery_fee_halalas" + "service_fee_halalas"
);

ALTER TABLE "notifications" DROP CONSTRAINT "notifications_one_target_check";
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_one_target_check" CHECK (
  num_nonnulls("order_id", "charity_sacrifice_id", "campaign_id", "occasion_request_id") = 1
);

INSERT INTO "occasion_types" ("code", "name_ar", "name_en", "description_ar", "description_en", "sort_order") VALUES
  ('wedding', 'زواج', 'Wedding', 'ذبائح حفل الزواج', 'Carcasses for a wedding', 1),
  ('aqiqah', 'عقيقة', 'Aqiqah', 'ذبيحة المولود', 'For a newborn', 2),
  ('funeral', 'عزاء', 'Funeral', 'ذبائح أيام العزاء', 'For the days of condolence', 3),
  ('eid', 'عزيمة عيد', 'Eid gathering', 'ذبائح عزيمة العيد', 'For an Eid gathering', 4),
  ('other', 'أخرى', 'Other', 'أي مناسبة ثانية', 'Any other occasion', 5);

INSERT INTO "occasion_settings" (
  "deposit_pct", "review_threshold_carcasses", "review_threshold_halalas", "balance_due_days_before",
  "quote_validity_hours", "carcasses_per_day", "arrival_windows", "product_ids", "updated_at"
) VALUES (
  30, 5, 1000000, 1, 48, 20,
  '[{"start":"08:00","end":"10:00"},{"start":"12:00","end":"14:00"},{"start":"17:00","end":"19:00"}]'::jsonb,
  '{}', CURRENT_TIMESTAMP
);
