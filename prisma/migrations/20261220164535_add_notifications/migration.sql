-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('BILL_CREATED', 'BILL_DUE_REMINDER');

-- CreateTable
CREATE TABLE "Notifications" (
    "id" SERIAL NOT NULL,
    "user_id" TEXT NOT NULL,
    "bill_id" INTEGER,
    "group_id" INTEGER,
    "type" "NotificationType" NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "message" VARCHAR(500) NOT NULL,
    "amount" INTEGER,
    "due_date" TIMESTAMP(3),
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Notifications_user_id_is_read_idx" ON "Notifications"("user_id", "is_read");

-- CreateIndex
CREATE INDEX "Notifications_bill_id_type_idx" ON "Notifications"("bill_id", "type");

-- CreateIndex
CREATE UNIQUE INDEX "Notifications_user_id_bill_id_type_key" ON "Notifications"("user_id", "bill_id", "type");

-- CreateIndex
CREATE INDEX "Bills_due_date_idx" ON "Bills"("due_date");

-- AddForeignKey
ALTER TABLE "Notifications" ADD CONSTRAINT "Notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notifications" ADD CONSTRAINT "Notifications_bill_id_fkey" FOREIGN KEY ("bill_id") REFERENCES "Bills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notifications" ADD CONSTRAINT "Notifications_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "Groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;
