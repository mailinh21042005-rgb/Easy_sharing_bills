"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

interface ReputationSummary {
  score: number;
  isLow: boolean;
  unreadAlertsCount: number;
}

function getReputationTone(score: number, isLow: boolean) {
  if (isLow || score < 50) {
    return {
      label: "Cảnh báo thấp",
      textColor: "text-[var(--danger)]",
      badgeStyle: "border-[var(--danger)]/30 bg-[var(--danger-soft)] text-[var(--danger)]",
      barColor: "bg-[var(--danger)]",
    };
  }
  if (score < 80) {
    return {
      label: "Cần chú ý",
      textColor: "text-[var(--warning)]",
      badgeStyle: "border-[var(--warning)]/30 bg-[var(--warning-soft)] text-[var(--warning)]",
      barColor: "bg-[var(--warning)]",
    };
  }
  return {
    label: "Uy tín tốt",
    textColor: "text-[var(--success)]",
    badgeStyle: "border-[var(--success)]/30 bg-[var(--success-soft)] text-[var(--success)]",
    barColor: "bg-[var(--success)]",
  };
}

export default function ReputationCard() {
  const { data: session, isPending } = authClient.useSession();
  const [data, setData] = useState<ReputationSummary | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchReputation = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const res = await fetch("/api/reputation/me", {
        cache: "no-store",
        signal,
      });
      if (!res.ok) return;
      const json: ReputationSummary = await res.json();
      if (!signal?.aborted) {
        setData(json);
      }
    } catch {
      // Bỏ qua khi abort hoặc mất mạng tạm thời
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!session?.user) {
      setData(null);
      return;
    }

    const controller = new AbortController();
    const refresh = () => void fetchReputation(controller.signal);
    refresh();
    window.addEventListener("refreshNavbarNotif", refresh);

    return () => {
      controller.abort();
      window.removeEventListener("refreshNavbarNotif", refresh);
    };
  }, [session?.user, fetchReputation]);

  if (isPending) {
    return (
      <section className="hud-card rounded-3xl p-5">
        <div className="h-4 w-28 animate-pulse rounded bg-[var(--surface-soft)]" />
        <div className="mt-3 h-8 w-24 animate-pulse rounded bg-[var(--surface-soft)]" />
        <div className="mt-4 h-2.5 w-full animate-pulse rounded-full bg-[var(--surface-soft)]" />
      </section>
    );
  }

  if (!session?.user) {
    return (
      <section className="hud-card rounded-3xl p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Điểm uy tín
          </span>
          <Link
            href="/login"
            className="text-xs font-semibold text-[var(--primary)] hover:underline"
          >
            Đăng nhập →
          </Link>
        </div>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          Đăng nhập để theo dõi điểm uy tín thanh toán và trạng thái đúng hạn của bạn.
        </p>
      </section>
    );
  }

  const score = data?.score ?? 100;
  const clampedScore = Math.max(0, Math.min(100, score));
  const tone = getReputationTone(score, data?.isLow ?? false);

  return (
    <section className="hud-card rounded-3xl p-5" aria-label="Điểm uy tín thanh toán">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--icon-background)] text-[var(--icon-color)]">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </span>
          <h2 className="text-sm font-semibold text-[var(--text)]">
            Điểm uy tín
          </h2>
        </div>

        <span
          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tone.badgeStyle}`}
        >
          {loading && !data ? "Đang tải..." : tone.label}
        </span>
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-1.5">
          <span className={`text-3xl font-bold tracking-tight ${tone.textColor}`}>
            {score}
          </span>
          <span className="text-sm font-medium text-[var(--text-muted)]">/ 100</span>
        </div>

        {(data?.isLow || (data?.unreadAlertsCount ?? 0) > 0) && (
          <Link
            href="/notifications"
            className="text-xs font-semibold text-[var(--primary)] transition hover:underline"
          >
            {data && data.unreadAlertsCount > 0
              ? `${data.unreadAlertsCount} cảnh báo mới →`
              : "Xem cảnh báo →"}
          </Link>
        )}
      </div>

      {/* Thanh tiến độ kèm vạch mốc cảnh báo 50 */}
      <div className="relative mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-soft)]">
        <div
          className={`h-full rounded-full transition-all duration-500 ${tone.barColor}`}
          style={{ width: `${clampedScore}%` }}
        />
        <div
          title="Ngưỡng cảnh báo (50 điểm)"
          className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-[var(--text-muted)]/60"
        />
      </div>

      <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
        <span>Trả trễ hạn: -5 điểm</span>
        <span>Ngưỡng cảnh báo: &lt; 50</span>
      </div>
    </section>
  );
}