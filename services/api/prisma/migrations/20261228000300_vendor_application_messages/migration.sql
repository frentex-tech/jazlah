-- Vendor application number and optional applicant fields (vendor-emails.md §3, §8). Additive only.

-- The application number, shown as V-<n>: existing rows in creation order from 1001, new rows continue.
CREATE SEQUENCE "vendor_applications_number_seq" AS INTEGER START WITH 1001;

ALTER TABLE "vendor_applications" ADD COLUMN "number" INTEGER;

UPDATE "vendor_applications" AS a
SET "number" = n."number"
FROM (
  SELECT "id", (ROW_NUMBER() OVER (ORDER BY "created_at", "id") + 1000)::INTEGER AS "number"
  FROM "vendor_applications"
) AS n
WHERE a."id" = n."id";

-- The next nextval is max + 1, or 1001 on an empty table.
SELECT setval('"vendor_applications_number_seq"', COALESCE((SELECT MAX("number") FROM "vendor_applications"), 1000));

ALTER TABLE "vendor_applications"
  ALTER COLUMN "number" SET DEFAULT nextval('"vendor_applications_number_seq"'),
  ALTER COLUMN "number" SET NOT NULL;

ALTER SEQUENCE "vendor_applications_number_seq" OWNED BY "vendor_applications"."number";

-- CreateIndex
CREATE UNIQUE INDEX "vendor_applications_number_key" ON "vendor_applications"("number");

-- AlterTable
ALTER TABLE "vendor_applications" ADD COLUMN "contact_email" TEXT,
ADD COLUMN "business_type" TEXT,
ADD COLUMN "bank_name" TEXT;

-- A contact email stored lowercase (as vendors_contact_email_check).
ALTER TABLE "vendor_applications" ADD CONSTRAINT "vendor_applications_contact_email_check" CHECK (
  "contact_email" IS NULL OR "contact_email" = lower("contact_email")
);

ALTER TABLE "vendor_applications" ADD CONSTRAINT "vendor_applications_business_type_check" CHECK (
  "business_type" IS NULL OR "business_type" IN ('butcher', 'slaughterhouse', 'farm')
);
