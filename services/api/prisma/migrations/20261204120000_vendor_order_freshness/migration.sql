-- AlterEnum
ALTER TYPE "media_rejection_reason" ADD VALUE 'DURATION_NOT_ALLOWED';

-- AlterTable
ALTER TABLE "media" ADD COLUMN     "duration_ms" INTEGER;

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "slaughtered_at" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "freshness_records" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_id" UUID NOT NULL,
    "slaughtered_at" TIMESTAMPTZ(3) NOT NULL,
    "vet_name" TEXT,
    "vet_stamp_media_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "freshness_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "freshness_record_media" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "record_id" UUID NOT NULL,
    "media_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "freshness_record_media_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "freshness_records_order_id_key" ON "freshness_records"("order_id");

-- CreateIndex
CREATE INDEX "freshness_records_vet_stamp_media_id_idx" ON "freshness_records"("vet_stamp_media_id");

-- CreateIndex
CREATE INDEX "freshness_record_media_media_id_idx" ON "freshness_record_media"("media_id");

-- CreateIndex
CREATE UNIQUE INDEX "freshness_record_media_record_id_media_id_key" ON "freshness_record_media"("record_id", "media_id");

-- CreateIndex
CREATE UNIQUE INDEX "freshness_record_media_record_id_position_key" ON "freshness_record_media"("record_id", "position");

-- AddForeignKey
ALTER TABLE "freshness_records" ADD CONSTRAINT "freshness_records_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "freshness_records" ADD CONSTRAINT "freshness_records_vet_stamp_media_id_fkey" FOREIGN KEY ("vet_stamp_media_id") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "freshness_record_media" ADD CONSTRAINT "freshness_record_media_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "freshness_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "freshness_record_media" ADD CONSTRAINT "freshness_record_media_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
