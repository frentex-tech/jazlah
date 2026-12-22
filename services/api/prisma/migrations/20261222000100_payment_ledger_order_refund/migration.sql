ALTER TABLE "payment_ledger_entries" ADD COLUMN "order_refund_id" UUID;

DROP INDEX "payment_ledger_entries_payment_id_kind_key";

CREATE UNIQUE INDEX "payment_ledger_entries_payment_id_kind_direct_key"
  ON "payment_ledger_entries"("payment_id", "kind")
  WHERE "order_refund_id" IS NULL;

CREATE UNIQUE INDEX "payment_ledger_entries_order_refund_id_key"
  ON "payment_ledger_entries"("order_refund_id");

CREATE INDEX "payment_ledger_entries_payment_id_kind_idx"
  ON "payment_ledger_entries"("payment_id", "kind");

ALTER TABLE "payment_ledger_entries"
  ADD CONSTRAINT "payment_ledger_entries_order_refund_id_fkey"
  FOREIGN KEY ("order_refund_id") REFERENCES "order_refunds"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
