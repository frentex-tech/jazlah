-- CreateEnum
CREATE TYPE "complaint_reason" AS ENUM ('product_quality', 'missing_items', 'late_delivery', 'other');

-- CreateEnum
CREATE TYPE "complaint_status" AS ENUM ('pending', 'resolved', 'rejected');

-- CreateEnum
CREATE TYPE "complaint_priority" AS ENUM ('normal', 'urgent');

-- CreateTable
CREATE TABLE "complaints" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "number" SERIAL NOT NULL,
    "user_id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "order_number" TEXT NOT NULL,
    "vendor_id" UUID NOT NULL,
    "reason" "complaint_reason" NOT NULL,
    "text" TEXT NOT NULL,
    "media_ids" UUID[],
    "status" "complaint_status" NOT NULL DEFAULT 'pending',
    "priority" "complaint_priority" NOT NULL DEFAULT 'normal',
    "assignee_id" UUID,
    "reply_to_customer" TEXT,
    "note" TEXT,
    "refund_halalas" INTEGER NOT NULL DEFAULT 0,
    "refund_destination" TEXT,
    "resolved_by_id" UUID,
    "resolved_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "complaints_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "complaints_user_id_created_at_id_idx" ON "complaints"("user_id", "created_at", "id");

-- CreateIndex
CREATE INDEX "complaints_order_id_idx" ON "complaints"("order_id");

-- CreateIndex
CREATE INDEX "complaints_vendor_id_idx" ON "complaints"("vendor_id");

-- CreateIndex
CREATE INDEX "complaints_assignee_id_idx" ON "complaints"("assignee_id");

-- CreateIndex
CREATE INDEX "complaints_resolved_by_id_idx" ON "complaints"("resolved_by_id");

-- CreateIndex
CREATE INDEX "complaints_created_at_id_idx" ON "complaints"("created_at", "id");

-- AddForeignKey
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_resolved_by_id_fkey" FOREIGN KEY ("resolved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- A complaint has at most 5 photos, and its refund is never negative.
ALTER TABLE "complaints"
  ADD CONSTRAINT "complaints_media_ids_check" CHECK (cardinality("media_ids") <= 5),
  ADD CONSTRAINT "complaints_refund_halalas_check" CHECK ("refund_halalas" >= 0);
