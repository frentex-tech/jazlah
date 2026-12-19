-- CreateEnum
CREATE TYPE "order_refund_destination" AS ENUM ('wallet', 'original');

-- CreateEnum
CREATE TYPE "order_refund_status" AS ENUM ('pending', 'succeeded', 'failed');

-- CreateTable
CREATE TABLE "order_refunds" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "amount_halalas" BIGINT NOT NULL,
    "destination" "order_refund_destination" NOT NULL,
    "status" "order_refund_status" NOT NULL,
    "payment_id" UUID,
    "reason" TEXT NOT NULL,
    "actor_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "order_refunds_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "order_refunds_order_id_created_at_idx" ON "order_refunds"("order_id", "created_at");

-- CreateIndex
CREATE INDEX "order_refunds_user_id_idx" ON "order_refunds"("user_id");

-- CreateIndex
CREATE INDEX "order_refunds_payment_id_idx" ON "order_refunds"("payment_id");

-- CreateIndex
CREATE INDEX "order_refunds_actor_id_idx" ON "order_refunds"("actor_id");

-- CreateIndex
CREATE INDEX "order_refunds_status_created_at_idx" ON "order_refunds"("status", "created_at");

-- CreateIndex
CREATE INDEX "order_refunds_created_at_idx" ON "order_refunds"("created_at");

-- AddForeignKey
ALTER TABLE "order_refunds" ADD CONSTRAINT "order_refunds_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_refunds" ADD CONSTRAINT "order_refunds_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_refunds" ADD CONSTRAINT "order_refunds_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_refunds" ADD CONSTRAINT "order_refunds_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- A refund moves money; a card refund names the payment it goes back to, a wallet refund none.
ALTER TABLE "order_refunds" ADD CONSTRAINT "order_refunds_amount_positive_check" CHECK ("amount_halalas" > 0);
ALTER TABLE "order_refunds" ADD CONSTRAINT "order_refunds_payment_destination_check" CHECK (("destination" = 'original') = ("payment_id" IS NOT NULL));
