-- Feed marketplace (FED-API-1, docs/contracts/v11-part4/feed.md §9). Additive only.

-- CreateEnum
CREATE TYPE "feed_unit" AS ENUM ('bale', 'ton', 'kg', 'bag');

-- CreateEnum
CREATE TYPE "feed_seller_application_status" AS ENUM ('pending', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "feed_listing_status" AS ENUM ('active', 'paused', 'expired', 'removed', 'deleted');

-- CreateEnum
CREATE TYPE "feed_buy_request_status" AS ENUM ('open', 'closed', 'expired', 'removed');

-- CreateEnum
CREATE TYPE "feed_rejection_reason" AS ENUM ('incomplete_info', 'invalid_registration', 'not_feed_business', 'other');

-- CreateEnum
CREATE TYPE "feed_removal_reason" AS ENUM ('prohibited_item', 'misleading', 'offensive_content', 'fraud', 'duplicate', 'other');

-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "feed_buy_request_id" UUID,
ADD COLUMN     "feed_listing_id" UUID;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "is_feed_seller" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "feed_types" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "is_hidden" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "feed_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feed_seller_applications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "business_name" TEXT NOT NULL,
    "cr_number" TEXT,
    "city" TEXT NOT NULL,
    "document_media_id" UUID,
    "notes" TEXT,
    "status" "feed_seller_application_status" NOT NULL DEFAULT 'pending',
    "rejection_reason_code" "feed_rejection_reason",
    "rejection_note" TEXT,
    "decided_at" TIMESTAMPTZ(3),
    "decided_by" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feed_seller_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feed_seller_application_types" (
    "application_id" UUID NOT NULL,
    "type_id" UUID NOT NULL,

    CONSTRAINT "feed_seller_application_types_pkey" PRIMARY KEY ("application_id","type_id")
);

-- CreateTable
CREATE TABLE "feed_listings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "seller_id" UUID NOT NULL,
    "type_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "quantity" INTEGER NOT NULL,
    "min_order_quantity" INTEGER,
    "unit" "feed_unit" NOT NULL,
    "unit_weight_kg" INTEGER,
    "price_halalas_per_unit" INTEGER NOT NULL,
    "city" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "point" geography(Point, 4326) GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint("longitude", "latitude"), 4326)::geography) STORED,
    "delivery_available" BOOLEAN NOT NULL,
    "delivery_notes" TEXT,
    "status" "feed_listing_status" NOT NULL DEFAULT 'active',
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "expiring_notice_for" TIMESTAMPTZ(3),
    "views_count" INTEGER NOT NULL DEFAULT 0,
    "removed_at" TIMESTAMPTZ(3),
    "removed_reason_code" "feed_removal_reason",
    "removed_note" TEXT,
    "removed_by" UUID,
    "deleted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "feed_listings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feed_listing_images" (
    "listing_id" UUID NOT NULL,
    "media_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "feed_listing_images_pkey" PRIMARY KEY ("listing_id","position")
);

-- CreateTable
CREATE TABLE "feed_buy_requests" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "requester_id" UUID NOT NULL,
    "type_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unit" "feed_unit" NOT NULL,
    "unit_weight_kg" INTEGER,
    "budget_halalas_per_unit" INTEGER,
    "city" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "point" geography(Point, 4326) GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint("longitude", "latitude"), 4326)::geography) STORED,
    "needed_by" DATE,
    "notes" TEXT,
    "status" "feed_buy_request_status" NOT NULL DEFAULT 'open',
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "removed_at" TIMESTAMPTZ(3),
    "removed_reason_code" "feed_removal_reason",
    "removed_note" TEXT,
    "removed_by" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "feed_buy_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feed_buy_request_responses" (
    "request_id" UUID NOT NULL,
    "seller_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feed_buy_request_responses_pkey" PRIMARY KEY ("request_id","seller_id")
);

-- CreateTable
CREATE TABLE "feed_settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "singleton" BOOLEAN NOT NULL DEFAULT true,
    "listing_days" INTEGER NOT NULL DEFAULT 30,
    "expiring_soon_hours" INTEGER NOT NULL DEFAULT 48,
    "buy_request_days" INTEGER NOT NULL DEFAULT 14,
    "max_active_listings" INTEGER NOT NULL DEFAULT 20,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "feed_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "feed_types_code_key" ON "feed_types"("code");

-- CreateIndex
CREATE INDEX "feed_seller_applications_user_id_created_at_idx" ON "feed_seller_applications"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "feed_seller_applications_status_created_at_idx" ON "feed_seller_applications"("status", "created_at");

-- CreateIndex
CREATE INDEX "feed_listings_status_expires_at_idx" ON "feed_listings"("status", "expires_at");

-- CreateIndex
CREATE INDEX "feed_listings_type_id_status_created_at_idx" ON "feed_listings"("type_id", "status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "feed_listings_seller_id_status_idx" ON "feed_listings"("seller_id", "status");

-- CreateIndex
CREATE INDEX "feed_listings_status_price_halalas_per_unit_idx" ON "feed_listings"("status", "price_halalas_per_unit");

-- CreateIndex
CREATE INDEX "feed_listings_point_idx" ON "feed_listings" USING GIST ("point");

-- CreateIndex
CREATE UNIQUE INDEX "feed_listing_images_media_id_key" ON "feed_listing_images"("media_id");

-- CreateIndex
CREATE INDEX "feed_buy_requests_status_expires_at_idx" ON "feed_buy_requests"("status", "expires_at");

-- CreateIndex
CREATE INDEX "feed_buy_requests_requester_id_status_idx" ON "feed_buy_requests"("requester_id", "status");

-- CreateIndex
CREATE INDEX "feed_buy_requests_point_idx" ON "feed_buy_requests" USING GIST ("point");

-- CreateIndex
CREATE UNIQUE INDEX "feed_settings_singleton_key" ON "feed_settings"("singleton");

-- CreateIndex
CREATE INDEX "notifications_feed_listing_id_idx" ON "notifications"("feed_listing_id");

-- CreateIndex
CREATE INDEX "notifications_feed_buy_request_id_idx" ON "notifications"("feed_buy_request_id");

-- AddForeignKey
ALTER TABLE "feed_seller_applications" ADD CONSTRAINT "feed_seller_applications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_seller_applications" ADD CONSTRAINT "feed_seller_applications_decided_by_fkey" FOREIGN KEY ("decided_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_seller_applications" ADD CONSTRAINT "feed_seller_applications_document_media_id_fkey" FOREIGN KEY ("document_media_id") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_seller_application_types" ADD CONSTRAINT "feed_seller_application_types_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "feed_seller_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_seller_application_types" ADD CONSTRAINT "feed_seller_application_types_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "feed_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_listings" ADD CONSTRAINT "feed_listings_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_listings" ADD CONSTRAINT "feed_listings_removed_by_fkey" FOREIGN KEY ("removed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_listings" ADD CONSTRAINT "feed_listings_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "feed_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_listing_images" ADD CONSTRAINT "feed_listing_images_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "feed_listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_listing_images" ADD CONSTRAINT "feed_listing_images_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_buy_requests" ADD CONSTRAINT "feed_buy_requests_requester_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_buy_requests" ADD CONSTRAINT "feed_buy_requests_removed_by_fkey" FOREIGN KEY ("removed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_buy_requests" ADD CONSTRAINT "feed_buy_requests_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "feed_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_buy_request_responses" ADD CONSTRAINT "feed_buy_request_responses_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "feed_buy_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_buy_request_responses" ADD CONSTRAINT "feed_buy_request_responses_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_feed_listing_id_fkey" FOREIGN KEY ("feed_listing_id") REFERENCES "feed_listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_feed_buy_request_id_fkey" FOREIGN KEY ("feed_buy_request_id") REFERENCES "feed_buy_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Hand-written: what Prisma cannot express (feed.md §9).

-- At most one pending application per user.
CREATE UNIQUE INDEX "feed_seller_applications_user_id_pending_key" ON "feed_seller_applications"("user_id") WHERE "status" = 'pending';

ALTER TABLE "feed_seller_applications" ADD CONSTRAINT "feed_seller_applications_cr_number_check" CHECK ("cr_number" IS NULL OR "cr_number" ~ '^[0-9]{10}$');
ALTER TABLE "feed_seller_applications" ADD CONSTRAINT "feed_seller_applications_rejection_check" CHECK (
  ("status" = 'rejected') = ("rejection_reason_code" IS NOT NULL)
  AND ("rejection_reason_code" IS DISTINCT FROM 'other' OR "rejection_note" IS NOT NULL)
);

ALTER TABLE "feed_types" ADD CONSTRAINT "feed_types_code_check" CHECK ("code" ~ '^[a-z0-9-]{2,40}$');

ALTER TABLE "feed_listings" ADD CONSTRAINT "feed_listings_amounts_check" CHECK (
  "quantity" BETWEEN 1 AND 1000000
  AND ("min_order_quantity" IS NULL OR "min_order_quantity" BETWEEN 1 AND "quantity")
  AND "price_halalas_per_unit" BETWEEN 1 AND 100000000
  AND "views_count" >= 0
);
ALTER TABLE "feed_listings" ADD CONSTRAINT "feed_listings_unit_weight_check" CHECK (
  ("unit" IN ('bale', 'bag') AND ("unit_weight_kg" IS NULL OR "unit_weight_kg" BETWEEN 1 AND 2000))
  OR ("unit" IN ('ton', 'kg') AND "unit_weight_kg" IS NULL)
);
ALTER TABLE "feed_listings" ADD CONSTRAINT "feed_listings_location_check" CHECK ("latitude" BETWEEN 16 AND 33 AND "longitude" BETWEEN 34 AND 56);
ALTER TABLE "feed_listings" ADD CONSTRAINT "feed_listings_removed_check" CHECK (
  ("status" = 'removed') = ("removed_reason_code" IS NOT NULL)
  AND ("removed_reason_code" IS DISTINCT FROM 'other' OR "removed_note" IS NOT NULL)
);

ALTER TABLE "feed_buy_requests" ADD CONSTRAINT "feed_buy_requests_amounts_check" CHECK (
  "quantity" BETWEEN 1 AND 1000000
  AND ("budget_halalas_per_unit" IS NULL OR "budget_halalas_per_unit" BETWEEN 1 AND 100000000)
);
ALTER TABLE "feed_buy_requests" ADD CONSTRAINT "feed_buy_requests_unit_weight_check" CHECK (
  ("unit" IN ('bale', 'bag') AND ("unit_weight_kg" IS NULL OR "unit_weight_kg" BETWEEN 1 AND 2000))
  OR ("unit" IN ('ton', 'kg') AND "unit_weight_kg" IS NULL)
);
ALTER TABLE "feed_buy_requests" ADD CONSTRAINT "feed_buy_requests_location_check" CHECK (
  ("latitude" IS NULL AND "longitude" IS NULL)
  OR ("latitude" BETWEEN 16 AND 33 AND "longitude" BETWEEN 34 AND 56)
);
ALTER TABLE "feed_buy_requests" ADD CONSTRAINT "feed_buy_requests_removed_check" CHECK (
  ("status" = 'removed') = ("removed_reason_code" IS NOT NULL)
  AND ("removed_reason_code" IS DISTINCT FROM 'other' OR "removed_note" IS NOT NULL)
);

ALTER TABLE "feed_settings" ADD CONSTRAINT "feed_settings_ranges_check" CHECK (
  "singleton"
  AND "listing_days" BETWEEN 7 AND 90
  AND "expiring_soon_hours" BETWEEN 6 AND 168
  AND "expiring_soon_hours" < "listing_days" * 24
  AND "buy_request_days" BETWEEN 1 AND 60
  AND "max_active_listings" BETWEEN 1 AND 200
);

-- A notification has exactly one target, now including the feed ones.
ALTER TABLE "notifications" DROP CONSTRAINT "notifications_one_target_check";
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_one_target_check" CHECK (
  num_nonnulls("order_id", "charity_sacrifice_id", "campaign_id", "occasion_request_id", "feed_listing_id", "feed_buy_request_id") = 1
);

-- Seed: the five starting feed types and the settings row.
INSERT INTO "feed_types" ("code", "name_ar", "name_en", "sort_order", "updated_at") VALUES
  ('alfalfa', 'برسيم', 'Alfalfa', 1, CURRENT_TIMESTAMP),
  ('barley', 'شعير', 'Barley', 2, CURRENT_TIMESTAMP),
  ('concentrate', 'علف مركز', 'Concentrate feed', 3, CURRENT_TIMESTAMP),
  ('straw', 'تبن', 'Straw', 4, CURRENT_TIMESTAMP),
  ('corn', 'ذرة', 'Corn', 5, CURRENT_TIMESTAMP);

INSERT INTO "feed_settings" ("updated_at") VALUES (CURRENT_TIMESTAMP);
