import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: string;
  subtext?: string;
  tone?: "default" | "success" | "danger" | "primary";
  icon: ReactNode;
}

export default function StatCard({
  label,
  value,
  subtext,
  tone = "default",
  icon,
}: StatCardProps) {
  const valueColor =
    tone === "success"
      ? "text-[var(--success)]"
      : tone === "danger"
      ? "text-[var(--danger)]"
      : tone === "primary"
      ? "text-[var(--primary)]"
      : "text-[var(--text)]";

  return (
    <div className="hud-card rounded-3xl p-6">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          {label}
        </span>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--icon-background)] text-[var(--icon-color)]">
          {icon}
        </div>
      </div>

      <p className={`mt-4 text-2xl font-bold tracking-tight ${valueColor}`}>
        {value}
      </p>

      {subtext && (
        <p className="mt-1.5 text-xs text-[var(--text-soft)]">{subtext}</p>
      )}
    </div>
  );
}