"use client";

import type { ReactNode } from "react";
import UserAvatar from "./UserAvatar";

export interface GroupMemberAvatar {
  name: string;
  avatar?: string | null;
}

interface GroupCardProps {
  icon: ReactNode;
  name: string;
  transactions: number;
  amount: string;
  members: GroupMemberAvatar[];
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

export default function GroupCard({
  icon,
  name,
  transactions,
  amount,
  members,
}: GroupCardProps) {
  return (
    <div className="hud-card rounded-3xl p-6">
      <div className="flex items-start justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--icon-background)] text-[var(--icon-color)]">
          {icon}
        </div>
        <span className="rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-3 py-1 text-xs font-medium text-[var(--text-muted)]">
          {transactions} giao dịch
        </span>
      </div>

      <h3 className="mt-5 text-lg font-semibold text-[var(--text)]">{name}</h3>
      <p className="mt-1 text-2xl font-bold text-[var(--primary)]">{amount}</p>

      <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4">
        <div className="flex -space-x-2">
          {members.slice(0, 4).map((member, idx) => (
            <UserAvatar
              key={idx}
              src={toAvatarUrl(member.avatar)}
              name={member.name}
              className="h-8 w-8 border-2 border-[var(--background)] text-xs"
            />
          ))}
          {members.length > 4 && (
            <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--background)] bg-[var(--surface-soft)] text-xs font-semibold text-[var(--text-muted)]">
              +{members.length - 4}
            </div>
          )}
        </div>
        <span className="text-xs font-medium text-[var(--text-muted)]">
          {members.length} thành viên
        </span>
      </div>
    </div>
  );
}