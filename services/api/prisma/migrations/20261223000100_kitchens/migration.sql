-- KIT-API-1 (#126): kitchens, dishes, cook options, the product order type, cooked cart
-- and order lines, and kitchen access (contract docs/contracts/v11-part3/kitchens.md §2.1).

-- CreateEnum
CREATE TYPE "kitchen_status" AS ENUM ('active', 'paused');

-- AlterTable
ALTER TABLE "cart_items" ADD COLUMN     "cook_dish_id" UUID;

-- AlterTable
ALTER TABLE "order_items" ADD COLUMN     "cook_dish_id" UUID;

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "dish_id" UUID,
ADD COLUMN     "order_type" "order_type" NOT NULL DEFAULT 'ready_meat';

-- AlterTable
ALTER TABLE "user_access" ADD COLUMN     "kitchen_id" UUID,
ADD COLUMN     "name" TEXT;

-- CreateTable
CREATE TABLE "dishes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "serves_people" INTEGER NOT NULL,
    "cost_halalas" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "dishes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kitchens" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "phone" TEXT,
    "daily_capacity" INTEGER NOT NULL,
    "status" "kitchen_status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "kitchens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kitchen_zones" (
    "kitchen_id" UUID NOT NULL,
    "zone_id" UUID NOT NULL,

    CONSTRAINT "kitchen_zones_pkey" PRIMARY KEY ("kitchen_id","zone_id")
);

-- CreateTable
CREATE TABLE "kitchen_dishes" (
    "kitchen_id" UUID NOT NULL,
    "dish_id" UUID NOT NULL,

    CONSTRAINT "kitchen_dishes_pkey" PRIMARY KEY ("kitchen_id","dish_id")
);

-- CreateTable
CREATE TABLE "kitchen_day_loads" (
    "kitchen_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "booked" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "kitchen_day_loads_pkey" PRIMARY KEY ("kitchen_id","date")
);

-- CreateTable
CREATE TABLE "product_cook_options" (
    "product_id" UUID NOT NULL,
    "dish_id" UUID NOT NULL,
    "extra_price_halalas" INTEGER NOT NULL,

    CONSTRAINT "product_cook_options_pkey" PRIMARY KEY ("product_id","dish_id")
);

-- CreateIndex
CREATE INDEX "dishes_is_active_name_ar_id_idx" ON "dishes"("is_active", "name_ar", "id");

-- CreateIndex
CREATE INDEX "dishes_name_ar_id_idx" ON "dishes"("name_ar", "id");

-- CreateIndex
CREATE INDEX "kitchens_name_ar_id_idx" ON "kitchens"("name_ar", "id");

-- CreateIndex
CREATE INDEX "kitchens_status_name_ar_id_idx" ON "kitchens"("status", "name_ar", "id");

-- CreateIndex
CREATE INDEX "kitchen_zones_zone_id_idx" ON "kitchen_zones"("zone_id");

-- CreateIndex
CREATE INDEX "kitchen_dishes_dish_id_idx" ON "kitchen_dishes"("dish_id");

-- CreateIndex
CREATE INDEX "product_cook_options_dish_id_idx" ON "product_cook_options"("dish_id");

-- CreateIndex
CREATE INDEX "products_order_type_status_idx" ON "products"("order_type", "status");

-- CreateIndex
CREATE INDEX "products_dish_id_idx" ON "products"("dish_id");

-- CreateIndex
CREATE INDEX "user_access_kitchen_id_idx" ON "user_access"("kitchen_id");

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_dish_id_fkey" FOREIGN KEY ("dish_id") REFERENCES "dishes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_zones" ADD CONSTRAINT "kitchen_zones_kitchen_id_fkey" FOREIGN KEY ("kitchen_id") REFERENCES "kitchens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_zones" ADD CONSTRAINT "kitchen_zones_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "coverage_zones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_dishes" ADD CONSTRAINT "kitchen_dishes_kitchen_id_fkey" FOREIGN KEY ("kitchen_id") REFERENCES "kitchens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_dishes" ADD CONSTRAINT "kitchen_dishes_dish_id_fkey" FOREIGN KEY ("dish_id") REFERENCES "dishes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_day_loads" ADD CONSTRAINT "kitchen_day_loads_kitchen_id_fkey" FOREIGN KEY ("kitchen_id") REFERENCES "kitchens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_cook_options" ADD CONSTRAINT "product_cook_options_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_cook_options" ADD CONSTRAINT "product_cook_options_dish_id_fkey" FOREIGN KEY ("dish_id") REFERENCES "dishes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_access" ADD CONSTRAINT "user_access_kitchen_id_fkey" FOREIGN KEY ("kitchen_id") REFERENCES "kitchens"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Names are unique in each language, case-insensitively.
CREATE UNIQUE INDEX "dishes_name_ar_key" ON "dishes" (lower("name_ar"));
CREATE UNIQUE INDEX "dishes_name_en_key" ON "dishes" (lower("name_en"));
CREATE UNIQUE INDEX "kitchens_name_ar_key" ON "kitchens" (lower("name_ar"));
CREATE UNIQUE INDEX "kitchens_name_en_key" ON "kitchens" (lower("name_en"));

ALTER TABLE "dishes" ADD CONSTRAINT "dishes_serves_people_check" CHECK ("serves_people" BETWEEN 1 AND 200);
ALTER TABLE "dishes" ADD CONSTRAINT "dishes_cost_check" CHECK ("cost_halalas" BETWEEN 0 AND 10000000);
ALTER TABLE "kitchens" ADD CONSTRAINT "kitchens_daily_capacity_check" CHECK ("daily_capacity" BETWEEN 1 AND 500);
ALTER TABLE "kitchens" ADD CONSTRAINT "kitchens_location_check" CHECK (
  "latitude" BETWEEN -90 AND 90 AND "longitude" BETWEEN -180 AND 180
);
ALTER TABLE "kitchen_day_loads" ADD CONSTRAINT "kitchen_day_loads_booked_check" CHECK ("booked" >= 0);
ALTER TABLE "product_cook_options" ADD CONSTRAINT "product_cook_options_extra_check" CHECK ("extra_price_halalas" BETWEEN 0 AND 10000000);

-- A product makes a ready-meat, cooked or Adha order; a cooked one names its dish. Every
-- existing row took the default (ready_meat, no dish).
ALTER TABLE "products" ADD CONSTRAINT "products_order_type_check" CHECK ("order_type" IN ('ready_meat', 'cooked', 'adha'));
ALTER TABLE "products" ADD CONSTRAINT "products_dish_check" CHECK (("order_type" = 'cooked') = ("dish_id" IS NOT NULL));

-- Kitchen access points at kitchens through kitchen_id (organisation_id keeps its vendors
-- foreign key). Kitchen accesses made before kitchens existed pointed at the platform
-- vendor (seeded development and review accounts): they are deactivated, not deleted, and
-- an invitation to a kitchen re-activates the same row. Order: drop the old check,
-- backfill, add the new one.
ALTER TABLE "user_access" DROP CONSTRAINT "user_access_organisation_check";
UPDATE "user_access"
SET "organisation_id" = NULL, "deactivated_at" = COALESCE("deactivated_at", CURRENT_TIMESTAMP), "updated_at" = CURRENT_TIMESTAMP
WHERE "audience" = 'kitchen';
ALTER TABLE "user_access" ADD CONSTRAINT "user_access_organisation_check" CHECK (
  ("audience" = 'admin' AND "organisation_id" IS NULL AND "kitchen_id" IS NULL)
  OR ("audience" = 'vendor' AND "organisation_id" IS NOT NULL AND "kitchen_id" IS NULL)
  OR ("audience" = 'kitchen' AND "organisation_id" IS NULL
      AND ("kitchen_id" IS NOT NULL OR "deactivated_at" IS NOT NULL))
);

-- How long before a cooking job is due it must have a kitchen (assignBy = dueAt - lead).
ALTER TABLE "operations_settings" ADD COLUMN "cooking_assign_lead_minutes" INTEGER NOT NULL DEFAULT 420;
ALTER TABLE "operations_settings" ADD CONSTRAINT "operations_settings_cooking_assign_lead_check" CHECK ("cooking_assign_lead_minutes" BETWEEN 60 AND 2880);
