-- A payment belongs to an order or, for Sahm Al-Khair, to a charity contribution.
-- AlterTable
ALTER TABLE "payments" ADD COLUMN     "charity_contribution_id" UUID,
ALTER COLUMN "order_id" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "payments_charity_contribution_id_idx" ON "payments"("charity_contribution_id");

-- Exactly one target: every existing row has an order_id, so it holds at once.
ALTER TABLE "payments" ADD CONSTRAINT "payments_one_target_check" CHECK (num_nonnulls("order_id", "charity_contribution_id") = 1);
