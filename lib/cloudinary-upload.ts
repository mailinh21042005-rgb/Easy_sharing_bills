import { createHash } from "node:crypto";
import { z } from "zod";

const cloudinaryConfigSchema = z.object({
  cloudName: z.string().regex(/^[A-Za-z0-9_-]+$/),
  apiKey: z.string().min(1),
  apiSecret: z.string().min(1),
});

const cloudinaryUploadResponseSchema = z.object({
  secure_url: z.url().refine((value) => new URL(value).hostname === "res.cloudinary.com"),
});

const cloudinaryErrorResponseSchema = z.object({
  error: z.object({ message: z.string() }),
});

export type CloudinaryUploadResult =
  | { success: true; url: string }
  | { success: false; error: string };

export async function uploadImageToCloudinary(
  file: File,
  publicId: string,
): Promise<CloudinaryUploadResult> {
  const config = cloudinaryConfigSchema.safeParse({
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  });

  if (!config.success) {
    return {
      success: false,
      error:
        "Cloudinary chưa được cấu hình. Hãy thiết lập các biến CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY và CLOUDINARY_API_SECRET.",
    };
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signedParams = {
    overwrite: "true",
    public_id: publicId,
    timestamp,
  };
  const signatureInput = Object.entries(signedParams)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
  const signature = createHash("sha1")
    .update(`${signatureInput}${config.data.apiSecret}`)
    .digest("hex");

  const uploadData = new FormData();
  uploadData.set("file", file);
  uploadData.set("api_key", config.data.apiKey);
  uploadData.set("overwrite", signedParams.overwrite);
  uploadData.set("public_id", publicId);
  uploadData.set("timestamp", timestamp);
  uploadData.set("signature", signature);

  let cloudinaryResponse: Response;
  try {
    cloudinaryResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${config.data.cloudName}/image/upload`,
      {
        method: "POST",
        body: uploadData,
        signal: AbortSignal.timeout(30_000),
      },
    );
  } catch (error) {
    if (
      error instanceof TypeError ||
      (error instanceof Error && error.name === "TimeoutError")
    ) {
      return {
        success: false,
        error: "Không thể kết nối Cloudinary. Vui lòng kiểm tra mạng và thử lại.",
      };
    }
    throw error;
  }

  let cloudinaryPayload: unknown;
  try {
    cloudinaryPayload = await cloudinaryResponse.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return { success: false, error: "Cloudinary trả về phản hồi không hợp lệ." };
    }
    throw error;
  }

  if (!cloudinaryResponse.ok) {
    const cloudinaryError =
      cloudinaryErrorResponseSchema.safeParse(cloudinaryPayload);
    return {
      success: false,
      error: cloudinaryError.success
        ? `Cloudinary: ${cloudinaryError.data.error.message}`
        : "Cloudinary không thể tải ảnh lên.",
    };
  }

  const uploadedImage =
    cloudinaryUploadResponseSchema.safeParse(cloudinaryPayload);
  if (!uploadedImage.success) {
    return { success: false, error: "Cloudinary trả về URL ảnh không hợp lệ." };
  }

  return { success: true, url: uploadedImage.data.secure_url };
}
