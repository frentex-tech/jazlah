-- Banners, pop-ups and static pages (CMS-API-1).

-- CreateTable
CREATE TABLE "cms_banners" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "image_ar_id" UUID NOT NULL,
    "image_en_id" UUID NOT NULL,
    "link_kind" TEXT,
    "link_id" UUID,
    "link_url" TEXT,
    "starts_at" TIMESTAMPTZ(3),
    "ends_at" TIMESTAMPTZ(3),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "cms_banners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cms_popups" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title_ar" TEXT NOT NULL,
    "title_en" TEXT NOT NULL,
    "body_ar" TEXT NOT NULL,
    "body_en" TEXT NOT NULL,
    "image_id" UUID,
    "link_kind" TEXT,
    "link_id" UUID,
    "link_url" TEXT,
    "frequency" TEXT NOT NULL DEFAULT 'once',
    "audience" TEXT NOT NULL DEFAULT 'all',
    "starts_at" TIMESTAMPTZ(3),
    "ends_at" TIMESTAMPTZ(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "cms_popups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cms_popup_views" (
    "popup_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "seen_on" DATE NOT NULL,

    CONSTRAINT "cms_popup_views_pkey" PRIMARY KEY ("popup_id","user_id","seen_on")
);

-- CreateTable
CREATE TABLE "cms_pages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "content_ar" TEXT NOT NULL,
    "content_en" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "cms_pages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "cms_banners_is_active_sort_order_idx" ON "cms_banners"("is_active", "sort_order");

-- CreateIndex
CREATE INDEX "cms_popups_is_active_idx" ON "cms_popups"("is_active");

-- CreateIndex
CREATE INDEX "cms_popup_views_user_id_idx" ON "cms_popup_views"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "cms_pages_slug_key" ON "cms_pages"("slug");

-- AddForeignKey
ALTER TABLE "cms_popup_views" ADD CONSTRAINT "cms_popup_views_popup_id_fkey" FOREIGN KEY ("popup_id") REFERENCES "cms_popups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cms_popup_views" ADD CONSTRAINT "cms_popup_views_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- A link is a kind with exactly what it needs: an id for a product, category or store,
-- an https URL for a url, nothing else for the app's own screens; or no link at all.
ALTER TABLE "cms_banners" ADD CONSTRAINT "cms_banners_link_check" CHECK (
  ("link_kind" IS NULL AND "link_id" IS NULL AND "link_url" IS NULL)
  OR ("link_kind" IN ('product', 'category', 'store') AND "link_id" IS NOT NULL AND "link_url" IS NULL)
  OR ("link_kind" = 'url' AND "link_id" IS NULL AND "link_url" LIKE 'https://%')
  OR ("link_kind" IN ('occasions', 'visits', 'feed') AND "link_id" IS NULL AND "link_url" IS NULL));
ALTER TABLE "cms_banners" ADD CONSTRAINT "cms_banners_window_check"
  CHECK ("starts_at" IS NULL OR "ends_at" IS NULL OR "ends_at" > "starts_at");
ALTER TABLE "cms_popups" ADD CONSTRAINT "cms_popups_link_check" CHECK (
  ("link_kind" IS NULL AND "link_id" IS NULL AND "link_url" IS NULL)
  OR ("link_kind" IN ('product', 'category', 'store') AND "link_id" IS NOT NULL AND "link_url" IS NULL)
  OR ("link_kind" = 'url' AND "link_id" IS NULL AND "link_url" LIKE 'https://%')
  OR ("link_kind" IN ('occasions', 'visits', 'feed') AND "link_id" IS NULL AND "link_url" IS NULL));
ALTER TABLE "cms_popups" ADD CONSTRAINT "cms_popups_window_check"
  CHECK ("starts_at" IS NULL OR "ends_at" IS NULL OR "ends_at" > "starts_at");
ALTER TABLE "cms_popups" ADD CONSTRAINT "cms_popups_frequency_check"
  CHECK ("frequency" IN ('once', 'daily', 'every_open'));
ALTER TABLE "cms_popups" ADD CONSTRAINT "cms_popups_audience_check"
  CHECK ("audience" IN ('all', 'new'));
ALTER TABLE "cms_pages" ADD CONSTRAINT "cms_pages_slug_check"
  CHECK ("slug" IN ('terms', 'privacy', 'faq', 'about'));
ALTER TABLE "cms_pages" ADD CONSTRAINT "cms_pages_version_check" CHECK ("version" >= 1);
