import { describe, expect, it } from "vitest";
import { coverImageSchema, MAX_COVER_IMAGE_BYTES } from "../lib/cover-image-validation";

describe("coverImageSchema", () => {
  it("accepts supported image files within the size limit", () => {
    const file = new File(["image"], "cover.webp", { type: "image/webp" });

    expect(coverImageSchema.safeParse({ coverImage: file }).success).toBe(true);
  });

  it("rejects empty files, unsupported formats, and oversized files", () => {
    const emptyFile = new File([], "cover.png", { type: "image/png" });
    const unsupportedFile = new File(["text"], "cover.txt", {
      type: "text/plain",
    });
    const oversizedFile = new File([new Uint8Array(MAX_COVER_IMAGE_BYTES + 1)], "cover.png", {
      type: "image/png",
    });

    expect(coverImageSchema.safeParse({ coverImage: emptyFile }).success).toBe(
      false,
    );
    expect(
      coverImageSchema.safeParse({ coverImage: unsupportedFile }).success,
    ).toBe(false);
    expect(
      coverImageSchema.safeParse({ coverImage: oversizedFile }).success,
    ).toBe(false);
  });
});
