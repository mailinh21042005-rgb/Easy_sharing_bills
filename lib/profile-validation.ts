import { z } from "zod";

const optionalText = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .transform((value) => value || null);

export const profileSchema = z.object({
  hodem: z.string().trim().min(1).max(20),
  tenlot: optionalText(20),
  ten: z.string().trim().min(1).max(10),
  username: z.string().trim().min(1).max(50),
  dienthoai: z
    .string()
    .trim()
    .transform((value) => value || null)
    .pipe(z.string().regex(/^\d{10}$/).nullable()),
  diaChi: optionalText(255),
  isDiaChiPublic: z.boolean(),
  soTaiKhoan: optionalText(50),
  isSoTaiKhoanPublic: z.boolean(),
  nganHang: optionalText(100),
  isNganHangPublic: z.boolean(),
});
