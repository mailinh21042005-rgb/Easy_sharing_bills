-- CreateTable
CREATE TABLE "Bills" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(150),
    "items_sum" INTEGER NOT NULL DEFAULT 0,
    "grand_total" INTEGER NOT NULL,
    "created_by" TEXT NOT NULL,
    "group_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Bills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillItems" (
    "id" SERIAL NOT NULL,
    "bill_id" INTEGER NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unit_price" INTEGER NOT NULL,
    "original_price" INTEGER,
    "total_price" INTEGER NOT NULL,

    CONSTRAINT "BillItems_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillParticipants" (
    "id" SERIAL NOT NULL,
    "bill_id" INTEGER NOT NULL,
    "user_id" TEXT,
    "name" VARCHAR(100) NOT NULL,
    "total_owed" INTEGER NOT NULL DEFAULT 0,
    "is_paid" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "BillParticipants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillItemShares" (
    "id" SERIAL NOT NULL,
    "bill_item_id" INTEGER NOT NULL,
    "participant_id" INTEGER NOT NULL,
    "portion" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "share_amount" INTEGER NOT NULL,

    CONSTRAINT "BillItemShares_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Bills_created_by_idx" ON "Bills"("created_by");

-- CreateIndex
CREATE INDEX "Bills_group_id_idx" ON "Bills"("group_id");

-- CreateIndex
CREATE INDEX "BillItems_bill_id_idx" ON "BillItems"("bill_id");

-- CreateIndex
CREATE INDEX "BillParticipants_bill_id_idx" ON "BillParticipants"("bill_id");

-- CreateIndex
CREATE INDEX "BillParticipants_user_id_idx" ON "BillParticipants"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "BillItemShares_bill_item_id_participant_id_key" ON "BillItemShares"("bill_item_id", "participant_id");

-- AddForeignKey
ALTER TABLE "Bills" ADD CONSTRAINT "Bills_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bills" ADD CONSTRAINT "Bills_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "Groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillItems" ADD CONSTRAINT "BillItems_bill_id_fkey" FOREIGN KEY ("bill_id") REFERENCES "Bills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillParticipants" ADD CONSTRAINT "BillParticipants_bill_id_fkey" FOREIGN KEY ("bill_id") REFERENCES "Bills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillParticipants" ADD CONSTRAINT "BillParticipants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillItemShares" ADD CONSTRAINT "BillItemShares_bill_item_id_fkey" FOREIGN KEY ("bill_item_id") REFERENCES "BillItems"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillItemShares" ADD CONSTRAINT "BillItemShares_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "BillParticipants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
