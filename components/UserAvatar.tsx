"use client";

import Image from "next/image";
import { useState } from "react";

interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  className?: string;
}

function isImageSource(value: string) {
  return /^(https?:\/\/|data:image\/|\/)/i.test(value);
}

export default function UserAvatar({
  src,
  name,
  className = "",
}: UserAvatarProps) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const imageSource = src && isImageSource(src) && failedSource !== src ? src : null;
  const initials =
    name
      ?.trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() || "U";

  return (
    <div
      aria-hidden="true"
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--avatar-background)] font-semibold text-[var(--avatar-text)] ${className}`}
    >
      {imageSource ? (
        <Image
          src={imageSource}
          alt=""
          fill
          sizes="96px"
          unoptimized
          className="object-cover"
          onError={() => setFailedSource(imageSource)}
        />
      ) : (
        initials
      )}
    </div>
  );
}
