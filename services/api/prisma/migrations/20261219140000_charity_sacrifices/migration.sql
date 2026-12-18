-- CreateEnum
CREATE TYPE "charity_animal" AS ENUM ('camel', 'cow', 'sheep');

-- CreateEnum
CREATE TYPE "charity_sacrifice_status" AS ENUM ('open', 'full', 'executed');

-- CreateEnum
CREATE TYPE "charity_contribution_status" AS ENUM ('pending_payment', 'paid', 'failed');

-- CreateEnum
CREATE TYPE "charity_intention" AS ENUM ('self', 'on_behalf');

-- CreateTable
CREATE TABLE "charity_sacrifices" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "number" SERIAL NOT NULL,
    "animal" "charity_animal" NOT NULL,
    "total_shares" INTEGER NOT NULL,
    "price_halalas_per_share" INTEGER NOT NULL,
    "status" "charity_sacrifice_status" NOT NULL DEFAULT 'open',
    "executed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "charity_sacrifices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "charity_contributions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "sacrifice_id" UUID NOT NULL,
    "shares" INTEGER NOT NULL,
    "amount_halalas" BIGINT NOT NULL,
    "intention" "charity_intention" NOT NULL,
    "on_behalf_of" TEXT,
    "status" "charity_contribution_status" NOT NULL DEFAULT 'pending_payment',
    "expires_at" TIMESTAMPTZ(3),
    "paid_at" TIMESTAMPTZ(3),
    "idempotency_key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "charity_contributions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "charity_settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "singleton" BOOLEAN NOT NULL DEFAULT true,
    "auto_open_next" BOOLEAN NOT NULL,
    "next_animal" "charity_animal" NOT NULL,
    "next_total_shares" INTEGER NOT NULL,
    "next_price_halalas_per_share" INTEGER NOT NULL,
    "max_shares_per_contribution" INTEGER NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "charity_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "charity_sacrifices_status_created_at_id_idx" ON "charity_sacrifices"("status", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "charity_sacrifices_created_at_id_idx" ON "charity_sacrifices"("created_at" DESC, "id" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "charity_sacrifices_number_key" ON "charity_sacrifices"("number");

-- CreateIndex
CREATE INDEX "charity_contributions_user_id_created_at_id_idx" ON "charity_contributions"("user_id", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "charity_contributions_sacrifice_id_created_at_id_idx" ON "charity_contributions"("sacrifice_id", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "charity_contributions_status_expires_at_idx" ON "charity_contributions"("status", "expires_at");

-- CreateIndex
CREATE INDEX "charity_contributions_paid_at_idx" ON "charity_contributions"("paid_at");

-- CreateIndex
CREATE UNIQUE INDEX "charity_contributions_user_id_idempotency_key_key" ON "charity_contributions"("user_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "charity_settings_singleton_key" ON "charity_settings"("singleton");

-- AddForeignKey
ALTER TABLE "charity_contributions" ADD CONSTRAINT "charity_contributions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charity_contributions" ADD CONSTRAINT "charity_contributions_sacrifice_id_fkey" FOREIGN KEY ("sacrifice_id") REFERENCES "charity_sacrifices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_charity_contribution_id_fkey" FOREIGN KEY ("charity_contribution_id") REFERENCES "charity_contributions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Shares and prices are positive.
ALTER TABLE "charity_sacrifices" ADD CONSTRAINT "charity_sacrifices_amounts_check" CHECK (
  "total_shares" > 0 AND "price_halalas_per_share" > 0
);
-- An executed sacrifice has its execution time, and only then.
ALTER TABLE "charity_sacrifices" ADD CONSTRAINT "charity_sacrifices_executed_check" CHECK (
  ("status" = 'executed') = ("executed_at" IS NOT NULL)
);
ALTER TABLE "charity_contributions" ADD CONSTRAINT "charity_contributions_amounts_check" CHECK (
  "shares" > 0 AND "amount_halalas" > 0
);
-- An intention on behalf of someone names them; one for oneself names no one.
ALTER TABLE "charity_contributions" ADD CONSTRAINT "charity_contributions_intention_check" CHECK (
  ("intention" = 'on_behalf') = ("on_behalf_of" IS NOT NULL)
);
-- A pending contribution holds until a time; a paid one has its payment time.
ALTER TABLE "charity_contributions" ADD CONSTRAINT "charity_contributions_status_check" CHECK (
  ("status" = 'pending_payment') = ("expires_at" IS NOT NULL)
  AND ("status" = 'paid') = ("paid_at" IS NOT NULL)
);
ALTER TABLE "charity_settings" ADD CONSTRAINT "charity_settings_singleton_check" CHECK ("singleton");
ALTER TABLE "charity_settings" ADD CONSTRAINT "charity_settings_amounts_check" CHECK (
  "next_total_shares" > 0 AND "next_price_halalas_per_share" > 0 AND "max_shares_per_contribution" > 0
);
