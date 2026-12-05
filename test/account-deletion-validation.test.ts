import { describe, expect, it } from "vitest";
import { accountDeletionSchema } from "../lib/account-deletion-validation";

describe("accountDeletionSchema", () => {
  it("accepts the exact deletion confirmation phrase", () => {
    expect(
      accountDeletionSchema.safeParse({
        confirmation: "XÓA TÀI KHOẢN",
      }).success,
    ).toBe(true);
  });

  it("rejects incomplete or incorrect confirmation text", () => {
    expect(
      accountDeletionSchema.safeParse({ confirmation: "XÓA" }).success,
    ).toBe(false);
    expect(
      accountDeletionSchema.safeParse({ confirmation: "XOA TAI KHOAN" })
        .success,
    ).toBe(false);
  });
});
