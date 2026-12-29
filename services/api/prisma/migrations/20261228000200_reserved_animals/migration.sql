-- CreateEnum
CREATE TYPE "reserved_animal_status" AS ENUM ('reserved', 'deposit_paid', 'scheduled', 'linked_occasion', 'slaughtered', 'cancelled');

-- CreateEnum
CREATE TYPE "reserved_animal_cancel_reason" AS ENUM ('deposit_expired', 'customer_cancelled', 'vendor_cancelled');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "wallet_transaction_kind" ADD VALUE 'animal_deposit_payment';
ALTER TYPE "wallet_transaction_kind" ADD VALUE 'animal_deposit_refund';

-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "reserved_animal_id" UUID;

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "deposit_halalas" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "reserved_animal_id" UUID,
ADD COLUMN     "visit_fee_credit_halalas" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "payments" ADD COLUMN     "reserved_animal_id" UUID;

-- CreateTable
CREATE TABLE "reserved_animals" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "number" SERIAL NOT NULL,
    "booking_id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "size_id" UUID NOT NULL,
    "tag_number" VARCHAR(32) NOT NULL,
    "weight_kg" DECIMAL(6,1),
    "age_months" INTEGER,
    "photo_media_id" UUID,
    "agreed_price_halalas" INTEGER NOT NULL,
    "deposit_halalas" INTEGER NOT NULL,
    "visit_fee_credit_halalas" INTEGER NOT NULL DEFAULT 0,
    "credited_booking_id" UUID,
    "deposit_due_at" TIMESTAMPTZ(3),
    "deposit_paid_with" TEXT,
    "refund_status" TEXT,
    "due_soon_notified_at" TIMESTAMPTZ(3),
    "status" "reserved_animal_status" NOT NULL DEFAULT 'reserved',
    "cancel_reason" "reserved_animal_cancel_reason",
    "cancel_note" VARCHAR(300),
    "order_id" UUID,
    "occasion_request_id" UUID,
    "registered_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deposit_paid_at" TIMESTAMPTZ(3),
    "scheduled_at" TIMESTAMPTZ(3),
    "slaughtered_at" TIMESTAMPTZ(3),
    "cancelled_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "reserved_animals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reserved_animal_orders" (
    "animal_id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reserved_animal_orders_pkey" PRIMARY KEY ("animal_id","order_id")
);

-- CreateIndex
CREATE INDEX "reserved_animals_booking_id_idx" ON "reserved_animals"("booking_id");

-- CreateIndex
CREATE INDEX "reserved_animals_credited_booking_id_idx" ON "reserved_animals"("credited_booking_id");

-- CreateIndex
CREATE INDEX "reserved_animals_vendor_id_registered_at_idx" ON "reserved_animals"("vendor_id", "registered_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "reserved_animals_user_id_registered_at_idx" ON "reserved_animals"("user_id", "registered_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "reserved_animals_product_id_idx" ON "reserved_animals"("product_id");

-- CreateIndex
CREATE INDEX "reserved_animals_size_id_idx" ON "reserved_animals"("size_id");

-- CreateIndex
CREATE INDEX "reserved_animals_photo_media_id_idx" ON "reserved_animals"("photo_media_id");

-- CreateIndex
CREATE INDEX "reserved_animals_occasion_request_id_idx" ON "reserved_animals"("occasion_request_id");

-- CreateIndex
CREATE INDEX "reserved_animals_status_deposit_due_at_idx" ON "reserved_animals"("status", "deposit_due_at");

-- CreateIndex
CREATE UNIQUE INDEX "reserved_animals_number_key" ON "reserved_animals"("number");

-- CreateIndex
CREATE UNIQUE INDEX "reserved_animals_order_id_key" ON "reserved_animals"("order_id");

-- CreateIndex
CREATE INDEX "reserved_animal_orders_order_id_idx" ON "reserved_animal_orders"("order_id");

-- CreateIndex
CREATE INDEX "notifications_reserved_animal_id_idx" ON "notifications"("reserved_animal_id");

-- CreateIndex
CREATE INDEX "orders_reserved_animal_id_idx" ON "orders"("reserved_animal_id");

-- CreateIndex
CREATE INDEX "payments_reserved_animal_id_idx" ON "payments"("reserved_animal_id");

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_reserved_animal_id_fkey" FOREIGN KEY ("reserved_animal_id") REFERENCES "reserved_animals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_reserved_animal_id_fkey" FOREIGN KEY ("reserved_animal_id") REFERENCES "reserved_animals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reserved_animals" ADD CONSTRAINT "reserved_animals_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "visit_bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reserved_animals" ADD CONSTRAINT "reserved_animals_credited_booking_id_fkey" FOREIGN KEY ("credited_booking_id") REFERENCES "visit_bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reserved_animals" ADD CONSTRAINT "reserved_animals_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reserved_animals" ADD CONSTRAINT "reserved_animals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reserved_animals" ADD CONSTRAINT "reserved_animals_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reserved_animals" ADD CONSTRAINT "reserved_animals_size_id_fkey" FOREIGN KEY ("size_id") REFERENCES "product_sizes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reserved_animals" ADD CONSTRAINT "reserved_animals_photo_media_id_fkey" FOREIGN KEY ("photo_media_id") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reserved_animals" ADD CONSTRAINT "reserved_animals_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reserved_animals" ADD CONSTRAINT "reserved_animals_occasion_request_id_fkey" FOREIGN KEY ("occasion_request_id") REFERENCES "occasion_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reserved_animal_orders" ADD CONSTRAINT "reserved_animal_orders_animal_id_fkey" FOREIGN KEY ("animal_id") REFERENCES "reserved_animals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reserved_animal_orders" ADD CONSTRAINT "reserved_animal_orders_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Hand-written (animals contract §9): rules Prisma does not model.
ALTER TABLE "reserved_animals" ADD CONSTRAINT "reserved_animals_money_check" CHECK (
  "agreed_price_halalas" > 0
  AND "deposit_halalas" >= 0
  AND "visit_fee_credit_halalas" >= 0
  AND "deposit_halalas" + "visit_fee_credit_halalas" <= "agreed_price_halalas"
);
ALTER TABLE "reserved_animals" ADD CONSTRAINT "reserved_animals_age_weight_check" CHECK (
  ("age_months" IS NULL OR "age_months" BETWEEN 0 AND 240)
  AND ("weight_kg" IS NULL OR "weight_kg" BETWEEN 0.1 AND 2000)
);
ALTER TABLE "reserved_animals" ADD CONSTRAINT "reserved_animals_deposit_paid_with_check" CHECK (
  "deposit_paid_with" IS NULL OR "deposit_paid_with" IN ('mada', 'card', 'wallet')
);
ALTER TABLE "reserved_animals" ADD CONSTRAINT "reserved_animals_refund_status_check" CHECK (
  "refund_status" IS NULL OR "refund_status" IN ('pending', 'refunded')
);
-- One live animal per tag number for a vendor, and one live animal takes a booking's fee credit.
CREATE UNIQUE INDEX "reserved_animals_vendor_id_tag_number_key" ON "reserved_animals"("vendor_id", lower("tag_number")) WHERE "status" <> 'cancelled';
CREATE UNIQUE INDEX "reserved_animals_credited_booking_id_key" ON "reserved_animals"("credited_booking_id") WHERE "credited_booking_id" IS NOT NULL AND "status" <> 'cancelled';

-- A payment has exactly one target: an order, a charity contribution, a visit booking or a reserved animal.
ALTER TABLE "payments" DROP CONSTRAINT "payments_one_target_check";
ALTER TABLE "payments" ADD CONSTRAINT "payments_one_target_check" CHECK (num_nonnulls("order_id", "charity_contribution_id", "visit_booking_id", "reserved_animal_id") = 1);

ALTER TABLE "notifications" DROP CONSTRAINT "notifications_one_target_check";
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_one_target_check" CHECK (
  num_nonnulls("order_id", "charity_sacrifice_id", "campaign_id", "occasion_request_id", "feed_listing_id", "feed_buy_request_id", "feed_seller_application_id", "feed_user_id", "visit_booking_id", "reserved_animal_id") = 1
);

-- The order total subtracts an animal's deposit and visit-fee credit (0 for every other order).
ALTER TABLE "orders" DROP CONSTRAINT "orders_total_check";
ALTER TABLE "orders" ADD CONSTRAINT "orders_total_check" CHECK (
  "total_halalas" = "subtotal_halalas" - "discount_halalas" - "points_discount_halalas" - "deposit_halalas" - "visit_fee_credit_halalas" + "delivery_fee_halalas" + "service_fee_halalas"
);
ALTER TABLE "orders" ADD CONSTRAINT "orders_animal_prepaid_check" CHECK (
  "deposit_halalas" >= 0 AND "visit_fee_credit_halalas" >= 0
  AND ("reserved_animal_id" IS NOT NULL OR ("deposit_halalas" = 0 AND "visit_fee_credit_halalas" = 0))
);
