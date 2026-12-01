"use client";

interface GroupCardProps {
  icon: string;
  name: string;
  transactions: number;
  amount: string;
  members: string[];
}

export default function GroupCard({
  icon,
  name,
  transactions,
  amount,
  members,
}: GroupCardProps) {
  return (
    <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm transition hover:border-[var(--primary)] hover:shadow-md">
      <div className="flex items-start justify-between">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--icon-background)] text-2xl">
          {icon}
        </div>
        <span className="rounded-full bg-[var(--surface-soft)] px-3 py-1 text-xs font-medium text-[var(--text-muted)]">
          {transactions} giao dịch
        </span>
      </div>

      <h3 className="mt-5 text-lg font-semibold text-[var(--text)]">{name}</h3>
      <p className="mt-1 text-2xl font-bold text-[var(--primary)]">{amount}</p>

      <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4">
        <div className="flex -space-x-2">
          {members.slice(0, 4).map((letter, idx) => (
            <div
              key={idx}
              className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--surface)] bg-[var(--avatar-background)] text-xs font-semibold text-[var(--avatar-text)]"
            >
              {letter}
            </div>
          ))}
          {members.length > 4 && (
            <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--surface)] bg-[var(--surface-soft)] text-xs font-semibold text-[var(--text-muted)]">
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