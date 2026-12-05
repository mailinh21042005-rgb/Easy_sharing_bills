"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "pulsoicon-react";
import { authClient } from "@/lib/auth-client";
import { uploadProfileAvatar, type ProfileFormState } from "./actions";

const initialState: ProfileFormState = { error: null };

export default function AvatarImageControl() {
  const [state, setState] = useState(initialState);
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { refetch } = authClient.useSession();
  const router = useRouter();

  return (
    <div className="absolute -bottom-1 -right-1 z-10">
      <input
        ref={fileInputRef}
        name="avatar"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        disabled={isPending}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (!file) return;

          setState(initialState);
          const formData = new FormData();
          formData.set("avatar", file);
          startTransition(async () => {
            const result = await uploadProfileAvatar(formData);
            setState(result);
            if (result.error === null) {
              await refetch({ query: { disableCookieCache: true } });
              router.refresh();
            }
          });
        }}
      />
      <button
        type="button"
        disabled={isPending}
        aria-label={isPending ? "Đang tải ảnh đại diện" : "Đổi ảnh đại diện"}
        title={isPending ? "Đang tải ảnh đại diện" : "Đổi ảnh đại diện"}
        aria-busy={isPending}
        onClick={() => {
          if (!fileInputRef.current) return;
          fileInputRef.current.value = "";
          fileInputRef.current.click();
        }}
        className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--surface)] [background:var(--button-primary)] text-[var(--button-primary-text)] shadow-md transition hover:opacity-90 disabled:cursor-wait disabled:opacity-70"
      >
        <Pencil size={15} />
      </button>
      {state.error && (
        <p
          role="alert"
          className="absolute right-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl bg-red-700/95 p-3 text-center text-xs text-white shadow-lg"
        >
          {state.error}
        </p>
      )}
    </div>
  );
}
