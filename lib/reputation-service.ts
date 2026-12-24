import {
  isLatePayment,
  deductLatePaymentPenalty,
  isLowReputation,
} from "./reputation";
import type { PaymentReputationInput } from "./reputation-types";

export function evaluateConfirmedPayment(
  payment: PaymentReputationInput,
  currentScore: number
) {
  const shouldDeduct =
    payment.userId !== null &&
    payment.totalOwed > 0 &&
    payment.isPaid &&
    payment.dueDate !== null &&
    payment.paidAt !== null &&
    payment.latePenaltyAppliedAt === null &&
    isLatePayment(payment.dueDate, payment.paidAt);

  const newScore = shouldDeduct
    ? deductLatePaymentPenalty(currentScore)
    : currentScore;

  return {
    shouldDeduct,
    newScore,
    lowReputation: isLowReputation(newScore),
  };
}
