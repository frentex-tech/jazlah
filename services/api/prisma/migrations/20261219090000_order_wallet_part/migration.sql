-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "wallet_halalas" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "wallet_restored_halalas" INTEGER NOT NULL DEFAULT 0;


-- Checks Prisma cannot express: the wallet parts are never negative and never more given back than taken.
ALTER TABLE "orders" ADD CONSTRAINT "orders_wallet_halalas_check" CHECK ("wallet_halalas" >= 0 AND "wallet_restored_halalas" >= 0 AND "wallet_restored_halalas" <= "wallet_halalas");
