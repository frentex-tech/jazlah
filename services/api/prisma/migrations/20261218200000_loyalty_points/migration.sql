-- Loyalty points (LOY-API-1): the per-customer account, the insert-only ledger and the rules.

-- CreateEnum
CREATE TYPE "points_transaction_type" AS ENUM ('earn', 'bonus', 'redeem', 'expire', 'reversal', 'admin_credit', 'admin_debit');

-- CreateTable
CREATE TABLE "points_accounts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "balance_points" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "points_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "points_transactions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "type" "points_transaction_type" NOT NULL,
    "points" INTEGER NOT NULL,
    "balance_after_points" INTEGER NOT NULL,
    "order_id" UUID,
    "note" TEXT,
    "expires_at" TIMESTAMPTZ(3),
    "idempotency_key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "points_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "loyalty_settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "singleton" BOOLEAN NOT NULL DEFAULT true,
    "points_per_riyal" INTEGER NOT NULL,
    "halalas_per_point" INTEGER NOT NULL,
    "minimum_redeem_points" INTEGER NOT NULL,
    "max_redeem_percent" INTEGER NOT NULL,
    "expiry_days" INTEGER NOT NULL,
    "story_published_points" INTEGER NOT NULL,
    "rating_points" INTEGER NOT NULL,
    "referral_points" INTEGER NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "loyalty_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "points_accounts_balance_points_idx" ON "points_accounts"("balance_points");

-- CreateIndex
CREATE UNIQUE INDEX "points_accounts_user_id_key" ON "points_accounts"("user_id");

-- CreateIndex
CREATE INDEX "points_transactions_user_id_created_at_id_idx" ON "points_transactions"("user_id", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "points_transactions_order_id_idx" ON "points_transactions"("order_id");

-- CreateIndex
CREATE INDEX "points_transactions_expires_at_idx" ON "points_transactions"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "points_transactions_idempotency_key_key" ON "points_transactions"("idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "loyalty_settings_singleton_key" ON "loyalty_settings"("singleton");

-- AddForeignKey
ALTER TABLE "points_accounts" ADD CONSTRAINT "points_accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "points_transactions" ADD CONSTRAINT "points_transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- One rules row at most.
ALTER TABLE "loyalty_settings" ADD CONSTRAINT "loyalty_settings_singleton_check" CHECK ("singleton");

-- A balance never goes below zero; an entry always moves points.
ALTER TABLE "points_accounts" ADD CONSTRAINT "points_accounts_balance_points_check" CHECK ("balance_points" >= 0);
ALTER TABLE "points_transactions" ADD CONSTRAINT "points_transactions_points_check" CHECK ("points" <> 0 AND "balance_after_points" >= 0);
