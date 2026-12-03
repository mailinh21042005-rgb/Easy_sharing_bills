interface DebtCardProps {
  name: string;
  group: string;
  amount: string;
  type: "owe" | "owed";
}

export default function DebtCard({ name, group, amount, type }: DebtCardProps) {
  const isOwed = type === "owed";

  return (
    <div className="hud-card flex items-center justify-between rounded-2xl p-4">
      <div className="flex items-center gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--avatar-background)] text-sm font-bold text-[var(--avatar-text)]">
          {name.charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="text-sm font-semibold text-[var(--text)]">{name}</p>
          <p className="text-xs text-[var(--text-muted)]">{group}</p>
        </div>
      </div>

      <div className="text-right">
        <p
          className={`text-sm font-bold ${
            isOwed ? "text-[var(--success)]" : "text-[var(--danger)]"
          }`}
        >
          {isOwed ? "+" : "-"}
          {amount}
        </p>
        <span
          className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
            isOwed
              ? "bg-[var(--success-soft)] text-[var(--success)]"
              : "bg-[var(--danger-soft)] text-[var(--danger)]"
          }`}
        >
          {isOwed ? "Nợ bạn" : "Bạn nợ"}
        </span>
      </div>
    </div>
  );
}