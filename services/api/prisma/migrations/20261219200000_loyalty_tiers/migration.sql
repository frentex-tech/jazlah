-- AlterTable
ALTER TABLE "loyalty_settings" ADD COLUMN     "gold_tier_points" INTEGER NOT NULL DEFAULT 5000,
ADD COLUMN     "platinum_tier_points" INTEGER NOT NULL DEFAULT 15000;

