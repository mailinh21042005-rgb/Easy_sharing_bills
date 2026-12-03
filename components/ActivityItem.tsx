import type { ReactNode } from "react";

interface ActivityItemProps {
  icon: ReactNode;
  name: string;
  person: string;
  date: string;
  amount: string;
}

export default function ActivityItem({
  icon,
  name,
  person,
  date,
  amount,
}: ActivityItemProps) {
  return (
    <div className="flex items-center justify-between border-b border-[var(--border)] py-4 last:border-b-0">
      <div className="flex items-center gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--icon-background)] text-[var(--icon-color)]">
          {icon}
        </div>
        <div>
          <p className="text-sm font-semibold text-[var(--text)]">{name}</p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            {person} • {date}
          </p>
        </div>
      </div>

      <p className="text-sm font-bold text-[var(--text)]">{amount}</p>
    </div>
  );
}