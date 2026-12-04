-- CreateEnum
CREATE TYPE "shipment_status" AS ENUM ('created', 'assigned', 'picked_up', 'in_transit', 'delivered', 'failed', 'cancelled', 'returned');

-- CreateEnum
CREATE TYPE "cod_settlement_status" AS ENUM ('pending', 'settled');

-- CreateTable
CREATE TABLE "shipments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "external_id" TEXT,
    "status" "shipment_status" NOT NULL DEFAULT 'created',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "courier_name" TEXT,
    "courier_phone" TEXT,
    "tracking_url" TEXT,
    "last_location" JSONB,
    "pickup_point" JSONB NOT NULL,
    "delivery_address" JSONB NOT NULL,
    "cod_amount_halalas" BIGINT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 1,
    "raw_last" JSONB,
    "dispatch_started_at" TIMESTAMPTZ(3),
    "dispatched_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shipments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipment_status_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "shipment_id" UUID NOT NULL,
    "from_status" "shipment_status",
    "to_status" "shipment_status" NOT NULL,
    "actor_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shipment_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipment_cash_collections" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "shipment_id" UUID NOT NULL,
    "amount_halalas" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shipment_cash_collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cod_settlements" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "provider" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "total_halalas" BIGINT NOT NULL,
    "status" "cod_settlement_status" NOT NULL DEFAULT 'pending',
    "settled_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cod_settlements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cod_settlement_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "settlement_id" UUID NOT NULL,
    "shipment_id" UUID NOT NULL,

    CONSTRAINT "cod_settlement_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "shipments_order_id_created_at_id_idx" ON "shipments"("order_id", "created_at", "id");

-- CreateIndex
CREATE INDEX "shipments_vendor_id_created_at_id_idx" ON "shipments"("vendor_id", "created_at", "id");

-- CreateIndex
CREATE INDEX "shipments_created_at_id_idx" ON "shipments"("created_at", "id");

-- CreateIndex
CREATE INDEX "shipment_status_history_shipment_id_created_at_idx" ON "shipment_status_history"("shipment_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "shipment_cash_collections_shipment_id_key" ON "shipment_cash_collections"("shipment_id");

-- CreateIndex
CREATE INDEX "cod_settlements_created_at_id_idx" ON "cod_settlements"("created_at", "id");

-- CreateIndex
CREATE UNIQUE INDEX "cod_settlements_provider_reference_key" ON "cod_settlements"("provider", "reference");

-- CreateIndex
CREATE UNIQUE INDEX "cod_settlement_items_shipment_id_key" ON "cod_settlement_items"("shipment_id");

-- CreateIndex
CREATE INDEX "cod_settlement_items_settlement_id_idx" ON "cod_settlement_items"("settlement_id");

-- AddForeignKey
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_status_history" ADD CONSTRAINT "shipment_status_history_shipment_id_fkey" FOREIGN KEY ("shipment_id") REFERENCES "shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_cash_collections" ADD CONSTRAINT "shipment_cash_collections_shipment_id_fkey" FOREIGN KEY ("shipment_id") REFERENCES "shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cod_settlement_items" ADD CONSTRAINT "cod_settlement_items_settlement_id_fkey" FOREIGN KEY ("settlement_id") REFERENCES "cod_settlements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cod_settlement_items" ADD CONSTRAINT "cod_settlement_items_shipment_id_fkey" FOREIGN KEY ("shipment_id") REFERENCES "shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Partial unique index: one open shipment per order; all completed attempts remain as history.
CREATE UNIQUE INDEX "shipments_one_active_order_key" ON "shipments" ("order_id") WHERE "active" = true;
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_cod_nonnegative_check" CHECK ("cod_amount_halalas" >= 0), ADD CONSTRAINT "shipments_attempts_positive_check" CHECK ("attempts" > 0);
ALTER TABLE "shipment_cash_collections" ADD CONSTRAINT "shipment_cash_collections_positive_check" CHECK ("amount_halalas" > 0);
ALTER TABLE "cod_settlements" ADD CONSTRAINT "cod_settlements_total_nonnegative_check" CHECK ("total_halalas" >= 0), ADD CONSTRAINT "cod_settlements_settled_at_check" CHECK (("status" = 'settled') = ("settled_at" IS NOT NULL));
