-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "points_discount_halalas" BIGINT NOT NULL DEFAULT 0;

-- Loyalty points redeemed at checkout (LOY-API-1): never negative, and part of the total.
ALTER TABLE "orders" ADD CONSTRAINT "orders_points_discount_check" CHECK ("points_discount_halalas" >= 0);

ALTER TABLE "orders" DROP CONSTRAINT "orders_total_check";
ALTER TABLE "orders" ADD CONSTRAINT "orders_total_check" CHECK (
  "total_halalas" = "subtotal_halalas" - "discount_halalas" - "points_discount_halalas" + "delivery_fee_halalas"
);
