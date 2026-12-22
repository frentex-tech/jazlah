-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "refund_pending_halalas" INTEGER NOT NULL DEFAULT 0;

-- The admin's «بانتظار الاسترداد» list (QA H-8): only the few orders with money left to refund.
CREATE INDEX "orders_refund_pending_created_at_id_idx" ON "orders"("created_at" DESC, "id" DESC) WHERE "refund_pending_halalas" > 0;

-- Backfill: what can still be refunded of each cancelled or returned order, as
-- `refundableOf` reads it live: the latest payment if captured, the wallet part held,
-- the cash couriers collected for a COD order, less refunds not failed.
UPDATE "orders" AS o
SET "refund_pending_halalas" = pending.halalas
FROM (
  SELECT
    x."id",
    (
      COALESCE((
        SELECT CASE WHEN p."status" = 'captured' THEN p."amount_halalas" ELSE 0 END
        FROM "payments" AS p
        WHERE p."order_id" = x."id"
        ORDER BY p."created_at" DESC, p."id" DESC
        LIMIT 1
      ), 0)
      + x."wallet_halalas" - x."wallet_restored_halalas"
      + CASE WHEN x."payment_method" = 'cod' THEN COALESCE((
          SELECT SUM(c."amount_halalas")
          FROM "shipment_cash_collections" AS c
          JOIN "shipments" AS s ON s."id" = c."shipment_id"
          WHERE s."order_id" = x."id"
        ), 0) ELSE 0 END
      - COALESCE((
          SELECT SUM(r."amount_halalas")
          FROM "order_refunds" AS r
          WHERE r."order_id" = x."id" AND r."status" <> 'failed'
        ), 0)
    )::INTEGER AS halalas
  FROM "orders" AS x
  WHERE x."status" IN ('cancelled', 'returned')
) AS pending
WHERE o."id" = pending."id" AND pending.halalas > 0;
