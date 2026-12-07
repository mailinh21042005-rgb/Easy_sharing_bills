export interface SavedBillRecord {
  id: string;
  createdAt: string;
  title: string;
  amount: number;
  grandTotal: number;
  itemCount: number;
}

export interface SpendingPoint {
  label: string;
  detailLabel: string;
  amount: number;
  billCount: number;
}

const WEEKDAY_LABELS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

// Gom chi tiêu theo 7 ngày gần nhất (tính đến hôm nay)
export function buildWeeklySpending(
  records: SavedBillRecord[],
  referenceDate = new Date()
): SpendingPoint[] {
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  const buckets: Array<SpendingPoint & { key: string }> = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");

    buckets.push({
      key,
      label: offset === 0 ? "H.nay" : WEEKDAY_LABELS[d.getDay()],
      detailLabel: `${dd}/${mm}`,
      amount: 0,
      billCount: 0,
    });
  }

  for (const record of records) {
    const d = new Date(record.createdAt);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const bucket = buckets.find((b) => b.key === key);
    if (bucket) {
      bucket.amount += record.amount;
      bucket.billCount += 1;
    }
  }

  return buckets.map(({ label, detailLabel, amount, billCount }) => ({
    label,
    detailLabel,
    amount,
    billCount,
  }));
}

// Gom chi tiêu theo 4 tuần của tháng hiện tại
export function buildMonthlySpending(
  records: SavedBillRecord[],
  referenceDate = new Date()
): SpendingPoint[] {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();

  const buckets: SpendingPoint[] = [
    { label: "Tuần 1", detailLabel: "Ngày 1–7", amount: 0, billCount: 0 },
    { label: "Tuần 2", detailLabel: "Ngày 8–14", amount: 0, billCount: 0 },
    { label: "Tuần 3", detailLabel: "Ngày 15–21", amount: 0, billCount: 0 },
    { label: "Tuần 4", detailLabel: "Ngày 22–hết tháng", amount: 0, billCount: 0 },
  ];

  for (const record of records) {
    const d = new Date(record.createdAt);
    if (Number.isNaN(d.getTime())) continue;
    if (d.getFullYear() !== year || d.getMonth() !== month) continue;

    const day = d.getDate();
    const weekIdx = Math.min(3, Math.floor((day - 1) / 7));
    buckets[weekIdx].amount += record.amount;
    buckets[weekIdx].billCount += 1;
  }

  return buckets;
}