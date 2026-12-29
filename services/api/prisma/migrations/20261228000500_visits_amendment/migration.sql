-- VIS-API-1 (#166): the visits contract amendment (visits.md §9.1). Additive only.

-- The booking number, shown `VS-<number>`, from 1001.
ALTER TABLE "visit_bookings" ADD COLUMN "number" SERIAL NOT NULL;
CREATE UNIQUE INDEX "visit_bookings_number_key" ON "visit_bookings"("number");
ALTER SEQUENCE "visit_bookings_number_seq" RESTART WITH 1001;

-- The vendor's arrival notes for visitors, per language; both null means none.
ALTER TABLE "vendors"
  ADD COLUMN "farm_instructions_ar" TEXT,
  ADD COLUMN "farm_instructions_en" TEXT;
ALTER TABLE "vendors" ADD CONSTRAINT "vendors_farm_instructions_check" CHECK (
  ("farm_instructions_ar" IS NULL OR char_length("farm_instructions_ar") BETWEEN 1 AND 500)
  AND ("farm_instructions_en" IS NULL OR char_length("farm_instructions_en") BETWEEN 1 AND 500)
);
