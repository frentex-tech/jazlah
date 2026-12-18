-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "charity_sacrifice_id" UUID,
ALTER COLUMN "order_id" DROP NOT NULL;

-- Every inbox item opens exactly one thing, so its data.id is never null (Prisma cannot express a check).
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_one_target_check" CHECK (num_nonnulls("order_id", "charity_sacrifice_id") = 1);
