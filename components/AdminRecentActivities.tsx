"use client";

import {
  MessageCircle,
  ReceiptText,
  UserRoundPlus,
  UsersRound,
} from "lucide-react";

export type AdminActivity = {
  id: string;
  type: "user" | "group" | "bill" | "message";
  title: string;
  description: string;
  createdAt: Date;
};

type Props = {
  activities: AdminActivity[];
};

const styles = {
  user: {
    icon: UserRoundPlus,
    color: "text-blue-600",
    bg: "bg-blue-500/10",
  },
  group: {
    icon: UsersRound,
    color: "text-violet-600",
    bg: "bg-violet-500/10",
  },
  bill: {
    icon: ReceiptText,
    color: "text-emerald-600",
    bg: "bg-emerald-500/10",
  },
  message: {
    icon: MessageCircle,
    color: "text-amber-600",
    bg: "bg-amber-500/10",
  },
};

function formatTime(date: Date) {
  const seconds = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 1000)
  );

  if (seconds < 60) return "Vừa xong";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} phút trước`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} giờ trước`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} ngày trước`;

  return date.toLocaleDateString("vi-VN");
}

export default function AdminRecentActivities({
  activities,
}: Props) {
  return (
    <section className="hud-card rounded-3xl p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">
            Hoạt động gần đây
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Những hoạt động mới nhất trên hệ thống
          </p>
        </div>

        <span className="rounded-full bg-[var(--primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--primary)]">
          {activities.length} hoạt động
        </span>
      </div>

      {activities.length === 0 ? (
        <p className="py-8 text-center text-sm text-[var(--text-muted)]">
          Chưa có hoạt động nào.
        </p>
      ) : (
        <div className="space-y-1">
          {activities.map((activity) => {
            const style = styles[activity.type];
            const Icon = style.icon;

            return (
              <div
                key={activity.id}
                className="flex items-start gap-3 rounded-2xl px-2 py-3 transition hover:bg-[var(--surface-soft)]"
              >
                <div
                  className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.bg} ${style.color}`}
                >
                  <Icon size={18} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    {activity.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-[var(--text-muted)]">
                    {activity.description}
                  </p>
                </div>

                <time
                  className="shrink-0 pt-1 text-[11px] text-[var(--text-muted)]"
                  title={activity.createdAt.toLocaleString("vi-VN")}
                >
                  {formatTime(activity.createdAt)}
                </time>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}