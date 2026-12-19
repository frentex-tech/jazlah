-- CreateEnum
CREATE TYPE "vendor_ledger_entry_kind" AS ENUM ('sale', 'refund', 'payout', 'adjustment');

-- CreateEnum
CREATE TYPE "finance_weekday" AS ENUM ('sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday');

-- CreateTable
CREATE TABLE "finance_settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "singleton" BOOLEAN NOT NULL DEFAULT true,
    "default_commission_basis_points" INTEGER NOT NULL,
    "payout_day" "finance_weekday" NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "finance_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_accounts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "vendor_id" UUID NOT NULL,
    "balance_halalas" BIGINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "vendor_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_ledger_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "account_id" UUID NOT NULL,
    "kind" "vendor_ledger_entry_kind" NOT NULL,
    "reference_type" TEXT NOT NULL,
    "reference_id" TEXT NOT NULL,
    "order_id" UUID,
    "order_number" TEXT,
    "reference" TEXT,
    "sales_halalas" BIGINT NOT NULL,
    "commission_halalas" BIGINT NOT NULL,
    "net_halalas" BIGINT NOT NULL,
    "balance_after_halalas" BIGINT NOT NULL,
    "commission_basis_points" INTEGER,
    "created_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vendor_ledger_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "finance_settings_singleton_key" ON "finance_settings"("singleton");

-- CreateIndex
CREATE INDEX "vendor_accounts_created_at_id_idx" ON "vendor_accounts"("created_at", "id");

-- CreateIndex
CREATE UNIQUE INDEX "vendor_accounts_vendor_id_key" ON "vendor_accounts"("vendor_id");

-- CreateIndex
CREATE INDEX "vendor_ledger_entries_account_id_created_at_id_idx" ON "vendor_ledger_entries"("account_id", "created_at", "id");

-- CreateIndex
CREATE INDEX "vendor_ledger_entries_order_id_idx" ON "vendor_ledger_entries"("order_id");

-- CreateIndex
CREATE INDEX "vendor_ledger_entries_created_by_id_idx" ON "vendor_ledger_entries"("created_by_id");

-- CreateIndex
CREATE INDEX "vendor_ledger_entries_kind_created_at_idx" ON "vendor_ledger_entries"("kind", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "vendor_ledger_entries_reference_type_reference_id_key" ON "vendor_ledger_entries"("reference_type", "reference_id");

-- AddForeignKey
ALTER TABLE "vendor_accounts" ADD CONSTRAINT "vendor_accounts_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_ledger_entries" ADD CONSTRAINT "vendor_ledger_entries_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "vendor_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_ledger_entries" ADD CONSTRAINT "vendor_ledger_entries_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_ledger_entries" ADD CONSTRAINT "vendor_ledger_entries_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- A single settings row.
ALTER TABLE "finance_settings" ADD CONSTRAINT "finance_settings_singleton_check" CHECK ("singleton");
ALTER TABLE "finance_settings" ADD CONSTRAINT "finance_settings_default_commission_check" CHECK ("default_commission_basis_points" BETWEEN 0 AND 10000);

-- An entry moves money, and a sale or a refund nets its sales and commission.
ALTER TABLE "vendor_ledger_entries" ADD CONSTRAINT "vendor_ledger_entries_net_nonzero_check" CHECK ("net_halalas" <> 0);
ALTER TABLE "vendor_ledger_entries" ADD CONSTRAINT "vendor_ledger_entries_net_check" CHECK (
  "kind" NOT IN ('sale', 'refund') OR "net_halalas" = "sales_halalas" + "commission_halalas"
);
