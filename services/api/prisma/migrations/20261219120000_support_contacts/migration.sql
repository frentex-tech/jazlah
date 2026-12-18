-- Support contacts customers see in the apps, admin-editable; null until an admin sets them.
ALTER TABLE "operations_settings" ADD COLUMN "support_whatsapp" TEXT,
ADD COLUMN "support_phone" TEXT;
