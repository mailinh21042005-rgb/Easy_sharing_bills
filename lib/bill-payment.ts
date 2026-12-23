import type { PrismaClient } from "../generated/prisma/client";
import { applyConfirmedPaymentPenaltyInTransaction } from "./reputation-persistence";

export async function confirmBillPayment(
  db: PrismaClient,
  billId: number,
  userId: string
) {
  return db.$transaction(
    async (tx) => {
      const bill = await tx.bill.findFirst({
        where: {
          id: billId,
          participants: { some: { user_id: userId } },
        },
        select: { id: true, created_by: true },
      });

      if (!bill) return { found: false };

      // The conditional update is the claim: concurrent requests cannot
      // both transition the same unpaid participant to paid.
      const updatedParticipants = await tx.billParticipant.updateManyAndReturn({
        where: {
          bill_id: billId,
          user_id: userId,
          is_paid: false,
        },
        data: { is_paid: true, paid_at: new Date() },
        select: { id: true, total_owed: true },
      });

      // Lam's flow groups all rows for the same user and bill.
      // Penalize one real debt, not each duplicate row in the bill.
      const participant = updatedParticipants.find((item) => item.total_owed > 0);
      if (participant && bill.created_by !== userId) {
        const alreadyPenalized = await tx.billParticipant.findFirst({
          where: {
            bill_id: billId,
            user_id: userId,
            late_penalty_applied_at: { not: null },
          },
          select: { id: true },
        });

        if (!alreadyPenalized) {
          await applyConfirmedPaymentPenaltyInTransaction(tx, {
            participantId: participant.id,
            billId,
            userId,
          });
        }
      }

      await tx.notification.updateMany({
        where: { bill_id: billId, user_id: userId, is_read: false },
        data: { is_read: true },
      });

      return { found: true };
    },
    { maxWait: 10000, timeout: 15000 }
  );
}
