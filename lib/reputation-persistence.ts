import type { Prisma } from "../generated/prisma/client";
import type { PaymentReputationInput } from "./reputation-types";
import { evaluateConfirmedPayment } from "./reputation-service";
import { LATE_PAYMENT_PENALTY, isLowReputation } from "./reputation";
import { createReputationAlerts } from "./reputation-alerts";

type PaymentIdentity = Pick<
  PaymentReputationInput,
  "participantId" | "billId" | "userId"
>;

// Called in the same transaction as the first payment confirmation.
export async function applyConfirmedPaymentPenaltyInTransaction(
  tx: Prisma.TransactionClient,
  payment: PaymentIdentity
) {
  const participant = await tx.billParticipant.findUnique({
    where: { id: payment.participantId },
    include: {
      user: { select: { reputation_score: true } },
      bill: { select: { due_date: true, created_by: true } },
    },
  });

  if (
    !participant ||
    !participant.user ||
    !participant.user_id ||
    participant.user_id !== payment.userId ||
    participant.bill_id !== payment.billId ||
    participant.bill.created_by === participant.user_id
  ) {
    return { applied: false };
  }

  const result = evaluateConfirmedPayment(
    {
      participantId: participant.id,
      billId: participant.bill_id,
      userId: participant.user_id,
      totalOwed: participant.total_owed,
      dueDate: participant.bill.due_date,
      paidAt: participant.paid_at,
      isPaid: participant.is_paid,
      latePenaltyAppliedAt: participant.late_penalty_applied_at,
    },
    participant.user.reputation_score
  );

  if (!result.shouldDeduct) {
    return { applied: false };
  }

  const claimed = await tx.billParticipant.updateMany({
    where: {
      id: participant.id,
      user_id: participant.user_id,
      bill_id: participant.bill_id,
      is_paid: true,
      total_owed: { gt: 0 },
      late_penalty_applied_at: null,
    },
    data: { late_penalty_applied_at: new Date() },
  });

  if (claimed.count !== 1) {
    return { applied: false };
  }

  const user = await tx.user.update({
    where: { id: participant.user_id },
    data: {
      reputation_score: { decrement: LATE_PAYMENT_PENALTY },
    },
    select: { reputation_score: true },
  });

  const previousScore = user.reputation_score + LATE_PAYMENT_PENALTY;
  if (!isLowReputation(previousScore) && isLowReputation(user.reputation_score)) {
    await createReputationAlerts(tx, participant.user_id, user.reputation_score);
  }

  return {
    applied: true,
    newScore: user.reputation_score,
    lowReputation: isLowReputation(user.reputation_score),
  };
}
