-- CreateEnum
CREATE TYPE "cooking_job_status" AS ENUM ('unassigned', 'assigned', 'meat_preparing', 'meat_sent', 'received', 'cooking', 'ready', 'picked_up', 'cancelled');

-- CreateEnum
CREATE TYPE "cooking_assigned_by" AS ENUM ('auto', 'admin');

-- CreateTable
CREATE TABLE "cooking_jobs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_id" UUID NOT NULL,
    "kitchen_id" UUID,
    "status" "cooking_job_status" NOT NULL,
    "assigned_by" "cooking_assigned_by",
    "due_at" TIMESTAMPTZ(3) NOT NULL,
    "due_date" DATE NOT NULL,
    "quantity" INTEGER NOT NULL,
    "meat_courier_name" TEXT,
    "meat_courier_phone" TEXT,
    "assigned_at" TIMESTAMPTZ(3),
    "meat_preparing_at" TIMESTAMPTZ(3),
    "meat_sent_at" TIMESTAMPTZ(3),
    "meat_received_at" TIMESTAMPTZ(3),
    "cooking_at" TIMESTAMPTZ(3),
    "ready_at" TIMESTAMPTZ(3),
    "picked_up_at" TIMESTAMPTZ(3),
    "delivered_at" TIMESTAMPTZ(3),
    "cancelled_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "cooking_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cooking_job_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "job_id" UUID NOT NULL,
    "order_item_id" UUID NOT NULL,
    "dish_id" UUID NOT NULL,
    "dish_name_ar" TEXT NOT NULL,
    "dish_name_en" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "servings" INTEGER NOT NULL,
    "dish_cost_halalas" INTEGER NOT NULL,
    "notes" TEXT,

    CONSTRAINT "cooking_job_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "cooking_jobs_kitchen_id_due_date_idx" ON "cooking_jobs"("kitchen_id", "due_date");

-- CreateIndex
CREATE INDEX "cooking_jobs_due_date_status_idx" ON "cooking_jobs"("due_date", "status");

-- CreateIndex
CREATE INDEX "cooking_jobs_status_due_date_idx" ON "cooking_jobs"("status", "due_date");

-- CreateIndex
CREATE UNIQUE INDEX "cooking_jobs_order_id_key" ON "cooking_jobs"("order_id");

-- CreateIndex
CREATE INDEX "cooking_job_items_job_id_idx" ON "cooking_job_items"("job_id");

-- CreateIndex
CREATE INDEX "cooking_job_items_dish_id_idx" ON "cooking_job_items"("dish_id");

-- CreateIndex
CREATE UNIQUE INDEX "cooking_job_items_order_item_id_key" ON "cooking_job_items"("order_item_id");

-- AddForeignKey
ALTER TABLE "cooking_jobs" ADD CONSTRAINT "cooking_jobs_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cooking_jobs" ADD CONSTRAINT "cooking_jobs_kitchen_id_fkey" FOREIGN KEY ("kitchen_id") REFERENCES "kitchens"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cooking_job_items" ADD CONSTRAINT "cooking_job_items_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "cooking_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cooking_job_items" ADD CONSTRAINT "cooking_job_items_order_item_id_fkey" FOREIGN KEY ("order_item_id") REFERENCES "order_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cooking_job_items" ADD CONSTRAINT "cooking_job_items_dish_id_fkey" FOREIGN KEY ("dish_id") REFERENCES "dishes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Checks Prisma cannot express (KIT-API-2, contract §2.2).
ALTER TABLE "cooking_jobs" ADD CONSTRAINT "cooking_jobs_quantity_check" CHECK ("quantity" >= 1);
ALTER TABLE "cooking_jobs" ADD CONSTRAINT "cooking_jobs_kitchen_check"
  CHECK ("status" IN ('unassigned', 'cancelled') OR "kitchen_id" IS NOT NULL);
ALTER TABLE "cooking_job_items" ADD CONSTRAINT "cooking_job_items_amounts_check"
  CHECK ("quantity" >= 1 AND "servings" >= 1 AND "dish_cost_halalas" >= 0);
