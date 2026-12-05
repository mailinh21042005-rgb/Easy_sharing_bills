import { describe, expect, it } from "vitest";
import { profileSchema } from "../lib/profile-validation";

const requiredProfileFields = {
  hodem: "Nguyen",
  ten: "An",
  username: "user_123",
};

describe("profileSchema", () => {
  it("allows optional profile fields to remain empty", () => {
    const result = profileSchema.safeParse({
      ...requiredProfileFields,
      tenlot: "",
      dienthoai: "",
      diaChi: "",
      soTaiKhoan: "",
      nganHang: "",
      isDiaChiPublic: false,
      isSoTaiKhoanPublic: false,
      isNganHangPublic: false,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toMatchObject({
        tenlot: null,
        dienthoai: null,
        diaChi: null,
        soTaiKhoan: null,
        nganHang: null,
      });
    }
  });

  it("requires non-null database fields and validates a supplied phone number", () => {
    expect(
      profileSchema.safeParse({
        ...requiredProfileFields,
        tenlot: "",
        dienthoai: "123",
        diaChi: "",
        soTaiKhoan: "",
        nganHang: "",
        isDiaChiPublic: false,
        isSoTaiKhoanPublic: false,
        isNganHangPublic: false,
      }).success,
    ).toBe(false);

    expect(
      profileSchema.safeParse({
        ten: "An",
        username: "user_123",
        tenlot: "",
        dienthoai: "",
        diaChi: "",
        soTaiKhoan: "",
        nganHang: "",
        isDiaChiPublic: false,
        isSoTaiKhoanPublic: false,
        isNganHangPublic: false,
      }).success,
    ).toBe(false);
  });
});
