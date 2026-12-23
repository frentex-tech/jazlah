-- AlterTable
ALTER TABLE "carts" ADD COLUMN     "adha_slot_id" UUID;

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "adha_slot_id" UUID;

-- CreateTable
CREATE TABLE "adha_seasons" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "singleton" BOOLEAN NOT NULL DEFAULT true,
    "hijri_year" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "booking_opens_at" TIMESTAMPTZ(3) NOT NULL,
    "early_booking_ends_at" TIMESTAMPTZ(3),
    "last_booking_date" DATE NOT NULL,
    "eid_date" DATE NOT NULL,
    "cancel_until_hours_before" INTEGER NOT NULL DEFAULT 48,
    "updated_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "adha_seasons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adha_days" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "season_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "methods" "product_fulfilment" NOT NULL,
    "cooking_allowed" BOOLEAN NOT NULL,
    "allowed_cut_ids" UUID[],
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "adha_days_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adha_slots" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "day_id" UUID NOT NULL,
    "start_minute" INTEGER NOT NULL,
    "end_minute" INTEGER NOT NULL,
    "capacity" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "adha_slots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adha_slot_bookings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slot_id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "carcasses_booked" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "adha_slot_bookings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "adha_seasons_updated_by_idx" ON "adha_seasons"("updated_by");

-- CreateIndex
CREATE UNIQUE INDEX "adha_seasons_singleton_key" ON "adha_seasons"("singleton");

-- CreateIndex
CREATE UNIQUE INDEX "adha_days_season_id_date_key" ON "adha_days"("season_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "adha_slots_day_id_start_minute_key" ON "adha_slots"("day_id", "start_minute");

-- CreateIndex
CREATE INDEX "adha_slot_bookings_vendor_id_idx" ON "adha_slot_bookings"("vendor_id");

-- CreateIndex
CREATE UNIQUE INDEX "adha_slot_bookings_slot_id_vendor_id_key" ON "adha_slot_bookings"("slot_id", "vendor_id");

-- CreateIndex
CREATE INDEX "carts_adha_slot_id_idx" ON "carts"("adha_slot_id");

-- CreateIndex
CREATE INDEX "orders_adha_slot_id_idx" ON "orders"("adha_slot_id");

-- AddForeignKey
ALTER TABLE "adha_seasons" ADD CONSTRAINT "adha_seasons_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "adha_days" ADD CONSTRAINT "adha_days_season_id_fkey" FOREIGN KEY ("season_id") REFERENCES "adha_seasons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "adha_slots" ADD CONSTRAINT "adha_slots_day_id_fkey" FOREIGN KEY ("day_id") REFERENCES "adha_days"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carts" ADD CONSTRAINT "carts_adha_slot_id_fkey" FOREIGN KEY ("adha_slot_id") REFERENCES "adha_slots"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_adha_slot_id_fkey" FOREIGN KEY ("adha_slot_id") REFERENCES "adha_slots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "adha_slot_bookings" ADD CONSTRAINT "adha_slot_bookings_slot_id_fkey" FOREIGN KEY ("slot_id") REFERENCES "adha_slots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "adha_slot_bookings" ADD CONSTRAINT "adha_slot_bookings_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Checks Prisma cannot express (database.md 2), mirroring the season DTO.
ALTER TABLE "adha_seasons" ADD CONSTRAINT "adha_seasons_singleton_check" CHECK ("singleton");
ALTER TABLE "adha_seasons" ADD CONSTRAINT "adha_seasons_hijri_year_check" CHECK ("hijri_year" BETWEEN 1440 AND 1600);
ALTER TABLE "adha_seasons" ADD CONSTRAINT "adha_seasons_cancel_until_hours_before_check" CHECK ("cancel_until_hours_before" BETWEEN 0 AND 168);
ALTER TABLE "adha_seasons" ADD CONSTRAINT "adha_seasons_early_booking_ends_at_check" CHECK ("early_booking_ends_at" IS NULL OR "early_booking_ends_at" >= "booking_opens_at");
-- NOT NULL as a check: Prisma writes scalar lists nullable, and a column NOT NULL would read as drift.
ALTER TABLE "adha_days" ADD CONSTRAINT "adha_days_allowed_cut_ids_check" CHECK ("allowed_cut_ids" IS NOT NULL AND cardinality("allowed_cut_ids") BETWEEN 1 AND 50);
ALTER TABLE "adha_slots" ADD CONSTRAINT "adha_slots_minutes_check" CHECK ("start_minute" >= 0 AND "end_minute" <= 1440 AND "end_minute" > "start_minute");
ALTER TABLE "adha_slots" ADD CONSTRAINT "adha_slots_capacity_check" CHECK ("capacity" BETWEEN 1 AND 10000);
ALTER TABLE "adha_slot_bookings" ADD CONSTRAINT "adha_slot_bookings_carcasses_booked_check" CHECK ("carcasses_booked" >= 0);

-- Data fix: cash on delivery is never offered for Eid al-Adha orders (contract §4.5).
UPDATE "operations_settings"
SET "cod_allowed_order_types" = array_remove("cod_allowed_order_types", 'adha')
WHERE 'adha' = ANY("cod_allowed_order_types");
