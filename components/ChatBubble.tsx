"use client";

import UserAvatar from "./UserAvatar";

export interface ChatMessageItem {
  id?: number;
  group_id?: number;
  user_id: string;
  sender?: string;
  text: string;
  created_at?: string;
  avatar?: string;
}

interface ChatBubbleProps {
  message: ChatMessageItem;
  isMe: boolean;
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
    <div className={`flex w-full ${isMe ? "justify-end" : "justify-start"}`}>
      {!isMe && (
        <UserAvatar
          src={avatar}
          name={sender}
          className="mr-2 mt-auto mb-5 h-8 w-8 text-xs shadow-sm"
        />
      )}

      <div
        className={`flex flex-col max-w-[75%] ${
          isMe ? "items-end" : "items-start"
        }`}
      >
        {!isMe && (
          <span className="mb-1 ml-1 text-xs text-[var(--text-muted)]">
            {sender}
          </span>
        )}

        <div
          className={`px-4 py-2.5 text-sm shadow-sm ${
            isMe
              ? "bg-[var(--primary)] text-[var(--primary-text)] rounded-2xl rounded-br-sm"
              : "bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] rounded-2xl rounded-bl-sm"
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