import { z } from "zod";
import { profileImageFileSchema } from "./cover-image-validation";

export const avatarImageSchema = z.object({
  avatar: profileImageFileSchema("Ảnh đại diện"),
});
