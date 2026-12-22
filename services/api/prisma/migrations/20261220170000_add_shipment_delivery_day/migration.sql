-- Each shipment keeps the day and window it was made for (a reschedule makes a new shipment).
-- Additive: nullable columns first (no table rewrite), backfill from the order's current day, then NOT NULL.
-- Old cancelled shipments of an order rescheduled before this migration take the order's current day.
ALTER TABLE "shipments"
    ADD COLUMN "delivery_date" DATE,
    ADD COLUMN "window_start" TEXT,
    ADD COLUMN "window_end" TEXT;

UPDATE "shipments" AS s
SET "delivery_date" = o."fulfilment_date",
    "window_start" = o."window_start",
    "window_end" = o."window_end"
FROM "orders" AS o
WHERE o."id" = s."order_id";

ALTER TABLE "shipments" ALTER COLUMN "delivery_date" SET NOT NULL;
