-- AlterTable
ALTER TABLE "audit_logs" ADD COLUMN     "after" JSONB,
ADD COLUMN     "before" JSONB,
ADD COLUMN     "entity_label" TEXT,
ADD COLUMN     "ip" TEXT,
ADD COLUMN     "number" SERIAL NOT NULL;

-- AlterTable
ALTER TABLE "user_access" ADD COLUMN     "last_sign_in_at" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "staff_roles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "is_owner" BOOLEAN NOT NULL DEFAULT false,
    "permissions" TEXT[],
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "staff_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_members" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "role_id" UUID NOT NULL,
    "deactivated_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "staff_members_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "staff_roles_created_at_id_idx" ON "staff_roles"("created_at", "id");

-- CreateIndex
CREATE INDEX "staff_members_role_id_idx" ON "staff_members"("role_id");

-- CreateIndex
CREATE INDEX "staff_members_created_at_id_idx" ON "staff_members"("created_at", "id");

-- CreateIndex
CREATE UNIQUE INDEX "staff_members_user_id_key" ON "staff_members"("user_id");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_id_idx" ON "audit_logs"("created_at", "id");

-- CreateIndex
CREATE INDEX "audit_logs_actor_id_created_at_idx" ON "audit_logs"("actor_id", "created_at");

-- AddForeignKey
ALTER TABLE "staff_members" ADD CONSTRAINT "staff_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_members" ADD CONSTRAINT "staff_members_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "staff_roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- One owner role; it allows every area, so its permissions stay empty.
INSERT INTO "staff_roles" ("name_ar", "name_en", "is_owner", "permissions", "updated_at")
VALUES ('المالك', 'Owner', true, ARRAY[]::TEXT[], CURRENT_TIMESTAMP);

-- Only one owner role can exist.
CREATE UNIQUE INDEX "staff_roles_is_owner_key" ON "staff_roles" ("is_owner") WHERE "is_owner";

-- Every existing admin becomes an owner, keeping whether their access is active, so
-- nobody loses access when roles arrive.
INSERT INTO "staff_members" ("user_id", "name", "role_id", "deactivated_at", "updated_at")
SELECT a."user_id",
       COALESCE(p."full_name", 'المالك'),
       (SELECT "id" FROM "staff_roles" WHERE "is_owner"),
       a."deactivated_at",
       CURRENT_TIMESTAMP
FROM "user_access" a
LEFT JOIN "customer_profiles" p ON p."user_id" = a."user_id"
WHERE a."audience" = 'admin';

-- Earlier sign-ins come from the sessions.
UPDATE "user_access" a
SET "last_sign_in_at" = s."at"
FROM (
  SELECT "user_id", "audience", MAX("created_at") AS "at"
  FROM "auth_sessions"
  GROUP BY "user_id", "audience"
) s
WHERE s."user_id" = a."user_id" AND s."audience" = a."audience";
