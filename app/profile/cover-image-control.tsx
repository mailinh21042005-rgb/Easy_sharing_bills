"use client";

import { useActionState, useRef } from "react";
import { Pencil } from "pulsoicon-react";
import {
  uploadProfileCover,
  type ProfileFormState,
} from "./actions";

const initialState: ProfileFormState = { error: null };

export default function CoverImageControl() {
  const [state, formAction, isPending] = useActionState(
    uploadProfileCover,
    initialState,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="absolute right-4 top-4 z-10"
    >
      <input
        ref={fileInputRef}
        name="coverImage"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        disabled={isPending}
        onChange={(event) => {
          if (event.currentTarget.files?.length) {
            formRef.current?.requestSubmit();
          }
        }}
      />
      <button
        type="button"
        disabled={isPending}
        aria-label={isPending ? "Đang tải ảnh bìa" : "Đổi ảnh bìa"}
        title={isPending ? "Đang tải ảnh bìa" : "Đổi ảnh bìa"}
        aria-busy={isPending}
        onClick={() => {
          if (!fileInputRef.current) return;
          fileInputRef.current.value = "";
          fileInputRef.current.click();
        }}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/50 [background:var(--button-primary)] text-[var(--button-primary-text)] shadow-md transition hover:opacity-90 disabled:cursor-wait disabled:opacity-70"
      >
        <Pencil size={18} />
      </button>
      {state.error && (
        <p
          role="alert"
          className="absolute right-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl bg-red-700/95 p-3 text-xs text-white shadow-lg"
        >
          {state.error}
        </p>
      )}
    </form>
  );
}
