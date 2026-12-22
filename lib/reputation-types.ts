export interface PaymentReputationInput {
  participantId: number;
  billId: number;
  userId: string | null;
  totalOwed: number;
  dueDate: Date | null;
  paidAt: Date | null;
  isPaid: boolean;
  latePenaltyAppliedAt: Date | null;
}
