const vnd = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
});

export function formatVND(amount: number) {
  return vnd.format(amount);
}

export function startOfMonth(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

const dateTimeVN = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
});

export function formatDateTime(date: Date | string) {
  return dateTimeVN.format(new Date(date));
}

export function formatFullName(user: {
  hodem: string;
  tenlot?: string | null;
  ten: string;
}) {
  return [user.hodem, user.tenlot, user.ten].filter(Boolean).join(' ');
}