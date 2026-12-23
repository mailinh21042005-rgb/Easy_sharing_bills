-- Add the reputation score and first payment-confirmation timestamp.
ALTER TABLE "Users" ADD COLUMN "reputation_score" INTEGER NOT NULL DEFAULT 100;

ALTER TABLE "BillParticipants"
ADD COLUMN "paid_at" TIMESTAMP(3),
ADD COLUMN "late_penalty_applied_at" TIMESTAMP(3);

-- Personal and group reputation alerts.
CREATE TABLE "ReputationAlert" (
    "id" SERIAL NOT NULL,
    "subject_user_id" TEXT NOT NULL,
    "recipient_user_id" TEXT NOT NULL,
    "group_id" INTEGER,
    "score" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "read_at" TIMESTAMP(3),
    CONSTRAINT "ReputationAlert_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ReputationAlert_recipient_user_id_created_at_idx"
ON "ReputationAlert"("recipient_user_id", "created_at");

ALTER TABLE "ReputationAlert" ADD CONSTRAINT "ReputationAlert_subject_user_id_fkey"
FOREIGN KEY ("subject_user_id") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ReputationAlert" ADD CONSTRAINT "ReputationAlert_recipient_user_id_fkey"
FOREIGN KEY ("recipient_user_id") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ReputationAlert" ADD CONSTRAINT "ReputationAlert_group_id_fkey"
FOREIGN KEY ("group_id") REFERENCES "Groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;
