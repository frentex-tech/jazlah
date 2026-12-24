-- CreateEnum
CREATE TYPE "occasion_balance_method" AS ENUM ('online', 'cod');

-- CreateEnum
CREATE TYPE "payment_occasion_part" AS ENUM ('deposit', 'balance', 'full');

-- AlterTable
ALTER TABLE "occasion_requests" ADD COLUMN     "balance_due_at" TIMESTAMPTZ(3),
ADD COLUMN     "balance_method" "occasion_balance_method",
ADD COLUMN     "balance_overdue_at" TIMESTAMPTZ(3),
ADD COLUMN     "deposit_paid_at" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "cod_halalas" BIGINT NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "payments" ADD COLUMN     "occasion_part" "payment_occasion_part";


-- A card-paid order's cash part is never negative.
ALTER TABLE "orders" ADD CONSTRAINT "orders_cod_halalas_check" CHECK ("cod_halalas" >= 0);

-- Only an order's payment pays a part of an occasion.
ALTER TABLE "payments" ADD CONSTRAINT "payments_occasion_part_check" CHECK ("occasion_part" IS NULL OR "order_id" IS NOT NULL);
