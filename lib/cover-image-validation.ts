import { z } from "zod";

export const MAX_PROFILE_IMAGE_BYTES = 3_500_000;
export const MAX_COVER_IMAGE_BYTES = MAX_PROFILE_IMAGE_BYTES;

export function profileImageFileSchema(label: string) {
  return z
    .file()
    .min(1, `${label} không được để trống.`)
    .max(MAX_PROFILE_IMAGE_BYTES, `${label} không được vượt quá 3.5 MB.`)
    .mime(
      ["image/jpeg", "image/png", "image/webp"],
      "Chỉ chấp nhận ảnh JPEG, PNG hoặc WebP.",
    );
}

export const coverImageSchema = z.object({
  coverImage: profileImageFileSchema("Ảnh bìa"),
});
