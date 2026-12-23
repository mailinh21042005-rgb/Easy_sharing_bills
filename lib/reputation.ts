export const LATE_PAYMENT_PENALTY = 5;
export const LOW_REPUTATION_THRESHOLD = 50;

export function isLatePayment(dueDate: Date, paidAt: Date): boolean {
  return paidAt.getTime() > dueDate.getTime();
}

export function deductLatePaymentPenalty(score: number): number {
  return score - LATE_PAYMENT_PENALTY;
}

export function isLowReputation(score: number): boolean {
  return score < LOW_REPUTATION_THRESHOLD;
}
