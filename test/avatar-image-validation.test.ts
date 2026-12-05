import { describe, expect, it } from "vitest";
import { avatarImageSchema } from "../lib/avatar-image-validation";
import { MAX_PROFILE_IMAGE_BYTES } from "../lib/cover-image-validation";

describe("avatarImageSchema", () => {
  it("accepts supported image files within the size limit", () => {
    const file = new File(["image"], "avatar.webp", { type: "image/webp" });

    expect(avatarImageSchema.safeParse({ avatar: file }).success).toBe(true);
  });

  it("rejects empty files, unsupported formats, and oversized files", () => {
    const emptyFile = new File([], "avatar.png", { type: "image/png" });
    const unsupportedFile = new File(["text"], "avatar.txt", {
      type: "text/plain",
    });
    const oversizedFile = new File(
      [new Uint8Array(MAX_PROFILE_IMAGE_BYTES + 1)],
      "avatar.png",
      { type: "image/png" },
    );

    expect(avatarImageSchema.safeParse({ avatar: emptyFile }).success).toBe(
      false,
    );
    expect(
      avatarImageSchema.safeParse({ avatar: unsupportedFile }).success,
    ).toBe(false);
    expect(
      avatarImageSchema.safeParse({ avatar: oversizedFile }).success,
    ).toBe(false);
  });
});
