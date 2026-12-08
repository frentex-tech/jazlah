-- CreateEnum
CREATE TYPE "payment_ledger_entry_kind" AS ENUM ('capture', 'refund');

-- CreateTable
CREATE TABLE "payment_ledger_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "payment_id" UUID NOT NULL,
    "kind" "payment_ledger_entry_kind" NOT NULL,
    "amount_halalas" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_ledger_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "payment_ledger_entries_payment_id_kind_key" ON "payment_ledger_entries"("payment_id", "kind");

-- AddForeignKey
ALTER TABLE "payment_ledger_entries" ADD CONSTRAINT "payment_ledger_entries_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Amounts are positive; the kind gives the direction.
ALTER TABLE "payment_ledger_entries" ADD CONSTRAINT "payment_ledger_entries_positive_check" CHECK ("amount_halalas" > 0);
