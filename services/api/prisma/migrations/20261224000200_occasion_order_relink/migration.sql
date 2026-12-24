-- OCC-F1 (#901): an expired request quoted again or changed gets a new order on its next first
-- payment, beside the order cancelled at expiry, which keeps its link to the request. At most
-- one order of a request is not cancelled: the partial unique index keeps the old guarantee
-- against two live orders (Prisma cannot express it; the schema has the plain index).

-- DropIndex
DROP INDEX "orders_occasion_request_id_key";

-- CreateIndex
CREATE INDEX "orders_occasion_request_id_idx" ON "orders"("occasion_request_id");

CREATE UNIQUE INDEX "orders_occasion_request_id_live_key" ON "orders"("occasion_request_id") WHERE "status" <> 'cancelled';
