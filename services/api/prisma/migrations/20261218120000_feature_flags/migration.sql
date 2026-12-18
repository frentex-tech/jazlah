-- AlterTable
ALTER TABLE "operations_settings" ADD COLUMN     "features" JSONB NOT NULL DEFAULT '{}';
