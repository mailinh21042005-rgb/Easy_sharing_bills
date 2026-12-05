import { z } from "zod";

export const accountDeletionSchema = z.object({
  confirmation: z
    .string()
    .trim()
    .refine((value) => value === "XÓA TÀI KHOẢN", {
      message: "Vui lòng nhập chính xác “XÓA TÀI KHOẢN” để xác nhận.",
    }),
});
