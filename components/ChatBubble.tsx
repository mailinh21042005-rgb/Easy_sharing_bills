"use client";

import UserAvatar from "./UserAvatar";

export interface ChatMessageItem {
  id?: number;
  group_id?: number;
  user_id: string;
  sender?: string;
  text: string;
  created_at?: string;
  avatar?: string | null;
}

interface ChatBubbleProps {
  message: ChatMessageItem;
  isMe: boolean;
}

function toAvatarUrl(value?: string | null): string | null {
  if (!value) return null;
  if (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("/") ||
    value.startsWith("data:")
  ) {
    return value;
  }
  return null;
}

export default function ChatBubble({ message, isMe }: ChatBubbleProps) {
  const { sender, text, created_at, avatar } = message;

  const timeString = created_at
    ? new Date(created_at).toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Vừa xong";

  return (
    <div
      className={`flex w-full min-w-0 ${isMe ? "justify-end" : "justify-start"}`}
    >
      {!isMe && (
        <div className="mb-5 mr-2 mt-auto shrink-0">
          <UserAvatar
            src={toAvatarUrl(avatar)}
            name={sender || "U"}
            className="h-8 w-8 text-xs shadow-sm"
          />
        </div>
      )}

      {/* Giới hạn độ rộng tối đa 2/3 màn hình khung chat */}
      <div
        className={`flex min-w-0 max-w-[66.67%] flex-col ${
          isMe ? "items-end" : "items-start"
        }`}
      >
        {!isMe && (
          <span className="mb-1 ml-1 max-w-full truncate text-xs text-[var(--text-muted)]">
            {sender}
          </span>
        )}

        <div
          className={`max-w-full whitespace-pre-wrap break-words [overflow-wrap:anywhere] px-4 py-2.5 text-sm shadow-sm ${
            isMe
              ? "rounded-2xl rounded-br-sm [background:var(--button-primary)] text-[var(--button-primary-text)]"
              : "rounded-2xl rounded-bl-sm border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
          }`}
        >
          {text}
        </div>

        <span className="mt-1 text-[10px] text-[var(--text-soft)]">
          {timeString}
        </span>
      </div>
    </div>
  );
}