import { describe, expect, it } from "vitest";
import {
  validateSignInInput,
  validateSignUpInput,
} from "../lib/auth-validation";

const validSignUpInput = {
  email: "  user@example.com ",
  password: "securepass1",
  hodem: " Nguyen ",
  tenlot: " Van ",
  ten: " An ",
  username: " user_123 ",
  dienthoai: "090-123-4567",
};

describe("svalidateSignUpInput", () => {
  it("normalizes valid registration fields", () => {
    const result = validateSignUpInput(validSignUpInput);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        ...validSignUpInput,
        email: "user@example.com",
        hodem: "Nguyen",
        tenlot: "Van",
        ten: "An",
        username: "user_123",
        dienthoai: "0901234567",
      });
    }
  });

  it.each([
    ["short password", { password: "short1" }],
    ["password without a number", { password: "passwordonly" }],
    ["password without a letter", { password: "123456789" }],
    ["invalid phone number", { dienthoai: "090123" }],
    ["missing required name", { hodem: "   " }],
    ["invalid email", { email: "not-an-email" }],
  ])("rejects %s", (_label, overrides) => {
    expect(
      validateSignUpInput({ ...validSignUpInput, ...overrides }).success,
    ).toBe(false);
  });
});

describe("validateSignInInput", () => {
  it("trims and accepts valid login credentials", () => {
    const result = validateSignInInput({
      email: " user@example.com ",
      password: "password",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        email: "user@example.com",
        password: "password",
      });
    }
  });

  it("rejects an invalid email or a password shorter than the form minimum", () => {
    expect(
      validateSignInInput({ email: "bad-email", password: "password" })
        .success,
    ).toBe(false);
    expect(
      validateSignInInput({ email: "user@example.com", password: "short" })
        .success,
    ).toBe(false);
  });
});
