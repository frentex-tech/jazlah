-- #1068 (P5U-3): a category whose products are whole animals, the only ones a vendor can
-- register as a reserved animal (animals.md §3.2). Additive: false for every existing row.
ALTER TABLE "categories" ADD COLUMN "is_whole_animal" BOOLEAN NOT NULL DEFAULT false;
