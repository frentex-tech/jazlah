-- AlterTable
ALTER TABLE "day_capacities" ADD COLUMN     "is_closed_by_vendor" BOOLEAN;

-- AlterTable
ALTER TABLE "vendor_capacities" ADD COLUMN     "closed_weekdays" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
ADD COLUMN     "vendor_orders_per_day" INTEGER;
