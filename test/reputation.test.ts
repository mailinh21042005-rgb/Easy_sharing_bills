import { describe, expect, it } from "vitest";
import {
  deductLatePaymentPenalty,
  isLatePayment,
  isLowReputation,
} from "../lib/reputation";

describe("Reputation rules", () => {
  const due = new Date("2026-12-18T12:00:00Z");
  it.each([-1, 0, 1])("checks payment offset %i ms", (offset) => {
    expect(isLatePayment(due, new Date(due.getTime() + offset))).toBe(offset > 0);
  });
  it.each([100, 50, 0])("deducts 5 from %i", (score) => {
    expect(deductLatePaymentPenalty(score)).toBe(score - 5);
  });
  it.each([51, 50, 49])("checks threshold at %i", (score) => {
    expect(isLowReputation(score)).toBe(score < 50);
  });
});
