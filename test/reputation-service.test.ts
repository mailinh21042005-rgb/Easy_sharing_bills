import { describe, expect, it } from "vitest";
import { evaluateConfirmedPayment } from "../lib/reputation-service";
import type { PaymentReputationInput } from "../lib/reputation-types";

const dueDate = new Date("2026-12-18T12:00:00Z");
const payment: PaymentReputationInput = {
  participantId: 1,
  billId: 1,
  userId: "payer",
  totalOwed: 100000,
  dueDate,
  paidAt: new Date("2026-12-19T12:00:00Z"),
  isPaid: true,
  latePenaltyAppliedAt: null,
};

describe("Late payment eligibility", () => {
  it("deducts five points for a valid late confirmation", () => {
    expect(evaluateConfirmedPayment(payment, 50)).toEqual({
      shouldDeduct: true,
      newScore: 45,
      lowReputation: true,
    });
  });

  const invalid: Array<[string, Partial<PaymentReputationInput>]> = [
    ["no user", { userId: null }],
    ["zero debt", { totalOwed: 0 }],
    ["unpaid", { isPaid: false }],
    ["no due date", { dueDate: null }],
    ["no payment timestamp", { paidAt: null }],
    ["already penalized", { latePenaltyAppliedAt: dueDate }],
    ["on time", { paidAt: dueDate }],
  ];
  it.each(invalid)("does not deduct when %s", (_name, changes) => {
    expect(evaluateConfirmedPayment({ ...payment, ...changes }, 50)).toEqual({
      shouldDeduct: false,
      newScore: 50,
      lowReputation: false,
    });
  });
});
