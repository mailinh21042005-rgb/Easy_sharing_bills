"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

export interface CompleteProfileState {
  error: string | null;
}

const profileSchema = z.object({
  hodem: z.string().trim().min(1, "Vui lòng nhập họ.").max(20),
  tenlot: z.string().trim().min(1, "Vui lòng nhập tên lót.").max(20),
  ten: z.string().trim().min(1, "Vui lòng nhập tên.").max(10),
  username: z.string().trim().min(1, "Vui lòng nhập tên đăng nhập.").max(50),
  dienthoai: z.string().regex(/^\d{10}$/, "Số điện thoại phải có 10 chữ số."),
});

export async function completeOAuthProfile(
  _previousState: CompleteProfileState,
  formData: FormData,
): Promise<CompleteProfileState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse({
    hodem: formData.get("hodem"),
    tenlot: formData.get("tenlot"),
    ten: formData.get("ten"),
    username: formData.get("username"),
    dienthoai: formData.get("dienthoai"),
  });

  if (!parsed.success) {
    const flattened = z.flattenError(parsed.error);
    const firstFieldError = Object.values(flattened.fieldErrors)
      .flat()
      .find(Boolean);
    return {
      error:
        firstFieldError ??
        flattened.formErrors[0] ??
        "Vui lòng kiểm tra lại thông tin.",
    };
  }

  const existingUser = await prisma.user.findUnique({
    where: { username: parsed.data.username },
    select: { id: true },
  });
  if (existingUser && existingUser.id !== user.id) {
    return { error: "Tên đăng nhập đã được sử dụng." };
  }

  const result = await prisma.user.updateMany({
    where: { id: user.id },
    data: {
      ...parsed.data,
      name: [parsed.data.hodem, parsed.data.tenlot, parsed.data.ten].join(" "),
    },
  });
  if (result.count !== 1) {
    return { error: "Không tìm thấy tài khoản để cập nhật hồ sơ." };
  }

  revalidatePath("/", "layout");
  redirect("/");
}
