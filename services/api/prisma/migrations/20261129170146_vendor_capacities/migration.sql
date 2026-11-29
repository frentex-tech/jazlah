-- CreateTable
CREATE TABLE "vendor_capacities" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "vendor_id" UUID NOT NULL,
    "orders_per_day" INTEGER,
    "carcasses_per_day" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "vendor_capacities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vendor_capacities_vendor_id_key" ON "vendor_capacities"("vendor_id");

-- AddForeignKey
ALTER TABLE "vendor_capacities" ADD CONSTRAINT "vendor_capacities_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Not expressible in Prisma: the limits the admin DTO also enforces.
ALTER TABLE "vendor_capacities" ADD CONSTRAINT "vendor_capacities_limits_check" CHECK (
  ("orders_per_day" IS NULL OR "orders_per_day" BETWEEN 1 AND 100000)
  AND ("carcasses_per_day" IS NULL OR "carcasses_per_day" BETWEEN 1 AND 100000)
);
