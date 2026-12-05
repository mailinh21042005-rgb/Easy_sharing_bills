"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { avatarImageSchema } from "@/lib/avatar-image-validation";
import { coverImageSchema } from "@/lib/cover-image-validation";
import { uploadImageToCloudinary } from "@/lib/cloudinary-upload";
import { profileSchema } from "@/lib/profile-validation";

export interface ProfileFormState {
  error: string | null;
}

export async function uploadProfileCover(
  _previousState: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const user = await requireUser();
  const parsedImage = coverImageSchema.safeParse({
    coverImage: formData.get("coverImage"),
  });

  if (!parsedImage.success) {
    return {
      error: parsedImage.error.issues[0]?.message ?? "Ảnh bìa không hợp lệ.",
    };
  }

  const uploadedImage = await uploadImageToCloudinary(
    parsedImage.data.coverImage,
    `profile-covers/${user.id}/cover`,
  );
  if (!uploadedImage.success) return { error: uploadedImage.error };

  const result = await prisma.user.updateMany({
    where: { id: user.id },
    data: { coverImage: uploadedImage.url },
  });
  if (result.count !== 1) {
    return { error: "Không tìm thấy tài khoản để cập nhật ảnh bìa." };
  }

  revalidatePath("/", "layout");
  redirect("/profile");
}

export async function uploadProfileAvatar(
  formData: FormData,
): Promise<ProfileFormState> {
  const user = await requireUser();
  const parsedImage = avatarImageSchema.safeParse({
    avatar: formData.get("avatar"),
  });

  if (!parsedImage.success) {
    return {
      error: parsedImage.error.issues[0]?.message ?? "Ảnh đại diện không hợp lệ.",
    };
  }

  const uploadedImage = await uploadImageToCloudinary(
    parsedImage.data.avatar,
    `profile-avatars/${user.id}/avatar`,
  );
  if (!uploadedImage.success) return { error: uploadedImage.error };

  const result = await prisma.user.updateMany({
    where: { id: user.id },
    data: { avatar: uploadedImage.url, image: uploadedImage.url },
  });
  if (result.count !== 1) {
    return { error: "Không tìm thấy tài khoản để cập nhật ảnh đại diện." };
  }

  revalidatePath("/", "layout");
  return { error: null };
}

export async function updateProfile(
  _previousState: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse({
    hodem: formData.get("hodem"),
    tenlot: formData.get("tenlot"),
    ten: formData.get("ten"),
    username: formData.get("username"),
    dienthoai: formData.get("dienthoai"),
    diaChi: formData.get("diaChi"),
    isDiaChiPublic: formData.get("isDiaChiPublic") === "on",
    soTaiKhoan: formData.get("soTaiKhoan"),
    isSoTaiKhoanPublic: formData.get("isSoTaiKhoanPublic") === "on",
    nganHang: formData.get("nganHang"),
    isNganHangPublic: formData.get("isNganHangPublic") === "on",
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
      name: [parsed.data.hodem, parsed.data.tenlot, parsed.data.ten]
        .filter(Boolean)
        .join(" "),
    },
  });
  if (result.count !== 1) {
    return { error: "Không tìm thấy tài khoản để cập nhật hồ sơ." };
  }

  revalidatePath("/", "layout");
  redirect("/profile");
}
