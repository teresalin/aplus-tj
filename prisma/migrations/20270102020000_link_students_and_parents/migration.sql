-- CreateEnum
CREATE TYPE "parent_relationship" AS ENUM ('Mother', 'Father', 'Grandparent', 'Guardian', 'Other');

-- CreateTable
CREATE TABLE "student_parent" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "student_id" UUID NOT NULL,
    "parent_id" UUID NOT NULL,
    "relationship" "parent_relationship" NOT NULL,
    "billing_contact" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_parent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "student_parent_parent_id_idx" ON "student_parent"("parent_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_parent_student_id_parent_id_key" ON "student_parent"("student_id", "parent_id");

-- AddForeignKey
ALTER TABLE "student_parent" ADD CONSTRAINT "student_parent_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_parent" ADD CONSTRAINT "student_parent_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "parent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- CreateIndex: one billing contact per student. Hand-written, because Prisma
-- can't express a partial index.
CREATE UNIQUE INDEX "student_parent_billing_contact_key" ON "student_parent"("student_id") WHERE "billing_contact";
