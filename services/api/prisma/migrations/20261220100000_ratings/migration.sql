-- Ratings (RAT-API-1): one per received order, with the products it held for their averages.

-- CreateTable
CREATE TABLE "ratings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "order_number" TEXT NOT NULL,
    "author_name" TEXT NOT NULL,
    "order_stars" INTEGER NOT NULL,
    "vendor_stars" INTEGER NOT NULL,
    "delivery_stars" INTEGER,
    "comment" TEXT,
    "is_hidden" BOOLEAN NOT NULL DEFAULT false,
    "hidden_reason" TEXT,
    "hidden_by" UUID,
    "hidden_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ratings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rating_products" (
    "rating_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,

    CONSTRAINT "rating_products_pkey" PRIMARY KEY ("rating_id","product_id")
);

-- CreateIndex
CREATE INDEX "ratings_vendor_id_created_at_id_idx" ON "ratings"("vendor_id", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "ratings_created_at_id_idx" ON "ratings"("created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "ratings_user_id_idx" ON "ratings"("user_id");

-- CreateIndex
CREATE INDEX "ratings_hidden_by_idx" ON "ratings"("hidden_by");

-- CreateIndex
CREATE UNIQUE INDEX "ratings_order_id_key" ON "ratings"("order_id");

-- CreateIndex
CREATE INDEX "rating_products_product_id_idx" ON "rating_products"("product_id");

-- AddForeignKey
ALTER TABLE "ratings" ADD CONSTRAINT "ratings_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ratings" ADD CONSTRAINT "ratings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ratings" ADD CONSTRAINT "ratings_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ratings" ADD CONSTRAINT "ratings_hidden_by_fkey" FOREIGN KEY ("hidden_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rating_products" ADD CONSTRAINT "rating_products_rating_id_fkey" FOREIGN KEY ("rating_id") REFERENCES "ratings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rating_products" ADD CONSTRAINT "rating_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Stars 1 to 5; a comment 1 to 500 characters; a reason, admin and time exactly when hidden.
ALTER TABLE "ratings" ADD CONSTRAINT "ratings_stars_check"
  CHECK ("order_stars" BETWEEN 1 AND 5
     AND "vendor_stars" BETWEEN 1 AND 5
     AND ("delivery_stars" IS NULL OR "delivery_stars" BETWEEN 1 AND 5));
ALTER TABLE "ratings" ADD CONSTRAINT "ratings_comment_length_check"
  CHECK ("comment" IS NULL OR char_length("comment") BETWEEN 1 AND 500);
ALTER TABLE "ratings" ADD CONSTRAINT "ratings_hidden_check"
  CHECK ("is_hidden" = ("hidden_reason" IS NOT NULL)
     AND "is_hidden" = ("hidden_at" IS NOT NULL)
     AND ("is_hidden" OR "hidden_by" IS NULL));

-- The denormalised rating counters a product card and a store header show (count, stars added up).
ALTER TABLE "products" ADD COLUMN "rating_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "rating_stars_total" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "vendors" ADD COLUMN "rating_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "rating_stars_total" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "products" ADD CONSTRAINT "products_rating_check"
  CHECK ("rating_count" >= 0 AND "rating_stars_total" BETWEEN "rating_count" AND 5 * "rating_count");
ALTER TABLE "vendors" ADD CONSTRAINT "vendors_rating_check"
  CHECK ("rating_count" >= 0 AND "rating_stars_total" BETWEEN "rating_count" AND 5 * "rating_count");
