-- CreateEnum
CREATE TYPE "charity_proof_kind" AS ENUM ('photo', 'video');

-- AlterTable
ALTER TABLE "charity_sacrifices" ADD COLUMN     "distribution_area_ar" TEXT,
ADD COLUMN     "distribution_area_en" TEXT,
ADD COLUMN     "families_served" INTEGER,
ADD COLUMN     "slaughtered_at" DATE;

-- CreateTable
CREATE TABLE "charity_sacrifice_proofs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "sacrifice_id" UUID NOT NULL,
    "media_id" UUID NOT NULL,
    "kind" "charity_proof_kind" NOT NULL,
    "url" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "charity_sacrifice_proofs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "charity_sacrifice_proofs_media_id_idx" ON "charity_sacrifice_proofs"("media_id");

-- CreateIndex
CREATE UNIQUE INDEX "charity_sacrifice_proofs_sacrifice_id_position_key" ON "charity_sacrifice_proofs"("sacrifice_id", "position");

-- AddForeignKey
ALTER TABLE "charity_sacrifice_proofs" ADD CONSTRAINT "charity_sacrifice_proofs_sacrifice_id_fkey" FOREIGN KEY ("sacrifice_id") REFERENCES "charity_sacrifices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charity_sacrifice_proofs" ADD CONSTRAINT "charity_sacrifice_proofs_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- The distribution area is given in both languages or not at all (Prisma cannot express a check).
ALTER TABLE "charity_sacrifices" ADD CONSTRAINT "charity_sacrifices_distribution_area_check" CHECK (num_nulls("distribution_area_ar", "distribution_area_en") IN (0, 2));
