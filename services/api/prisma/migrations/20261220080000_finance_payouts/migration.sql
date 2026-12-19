-- CreateEnum
CREATE TYPE "vendor_payout_status" AS ENUM ('scheduled', 'paid', 'on_hold');

-- CreateTable
CREATE TABLE "vendor_payouts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "number" SERIAL NOT NULL,
    "vendor_id" UUID NOT NULL,
    "amount_halalas" BIGINT NOT NULL,
    "status" "vendor_payout_status" NOT NULL,
    "period_start" DATE NOT NULL,
    "period_end" DATE NOT NULL,
    "scheduled_for" DATE NOT NULL,
    "transfer_ref" TEXT,
    "paid_at" TIMESTAMPTZ(3),
    "paid_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "vendor_payouts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vendor_payouts_created_at_id_idx" ON "vendor_payouts"("created_at", "id");

-- CreateIndex
CREATE INDEX "vendor_payouts_vendor_id_created_at_id_idx" ON "vendor_payouts"("vendor_id", "created_at", "id");

-- CreateIndex
CREATE INDEX "vendor_payouts_status_created_at_id_idx" ON "vendor_payouts"("status", "created_at", "id");

-- CreateIndex
CREATE INDEX "vendor_payouts_paid_by_id_idx" ON "vendor_payouts"("paid_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "vendor_payouts_vendor_id_scheduled_for_key" ON "vendor_payouts"("vendor_id", "scheduled_for");

-- CreateIndex
CREATE UNIQUE INDEX "vendor_payouts_number_key" ON "vendor_payouts"("number");

-- AddForeignKey
ALTER TABLE "vendor_payouts" ADD CONSTRAINT "vendor_payouts_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_payouts" ADD CONSTRAINT "vendor_payouts_paid_by_id_fkey" FOREIGN KEY ("paid_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- A payout moves money, and a paid one carries its transfer.
ALTER TABLE "vendor_payouts" ADD CONSTRAINT "vendor_payouts_amount_check" CHECK ("amount_halalas" > 0);
ALTER TABLE "vendor_payouts" ADD CONSTRAINT "vendor_payouts_paid_check" CHECK (("status" = 'paid') = ("transfer_ref" IS NOT NULL AND "paid_at" IS NOT NULL AND "paid_by_id" IS NOT NULL));
