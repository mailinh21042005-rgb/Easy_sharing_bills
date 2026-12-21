import Link from "next/link";
import { prisma } from "@/lib/prisma";
import WeatherWidget from "@/components/WeatherWidget";
import AdminIcon from "@/components/AdminIcon";
import AdminGrowthChart from "@/components/AdminGrowthChart";
import AdminRecentActivities, {
  type AdminActivity,
} from "@/components/AdminRecentActivities";

export const dynamic = "force-dynamic";

const TIME_ZONE = "Asia/Ho_Chi_Minh";

// Lời chào thay đổi theo thời gian trong ngày
function getTimeGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: TIME_ZONE,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date())
  );

  if (hour >= 5 && hour < 11) {
    return "Chào buổi sáng, ngày mới tràn đầy năng lượng";
  }

  if (hour >= 11 && hour < 13) {
    return "Buổi trưa an lành, chúc bạn có những phút giây thư giãn";
  }

  if (hour >= 13 && hour < 18) {
    return "Chào buổi chiều, chúc bạn một ngày làm việc hiệu quả";
  }

  if (hour >= 18 && hour < 22) {
    return "Buổi tối an nhiên, hãy nghỉ ngơi và tận hưởng khoảnh khắc thư giãn";
  }

  return "Đêm khuya thanh vắng";
}

// Lấy năm hiện tại theo múi giờ Việt Nam
function getVietnamYear(date: Date) {
  return Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: TIME_ZONE,
      year: "numeric",
    })
      .formatToParts(date)
      .find((part) => part.type === "year")?.value
  );
}

// Chuyển ngày thành YYYY-MM-DD theo giờ Việt Nam
function getVietnamDateKey(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

// Ghép họ tên người dùng
function getDisplayName(user: {
  hodem: string;
  tenlot: string | null;
  ten: string;
}) {
  return [user.hodem, user.tenlot, user.ten]
    .filter(Boolean)
    .join(" ");
}

export default async function AdminPage() {
  const now = new Date();
  const currentYear = getVietnamYear(now);

  // Ngày hiện tại tại Việt Nam
  const currentDate = new Intl.DateTimeFormat("vi-VN", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(now);

  const greeting = getTimeGreeting();

  // Mốc đầu năm và đầu năm tiếp theo theo giờ Việt Nam (UTC+7)
  const yearStart = new Date(
    Date.UTC(currentYear, 0, 1) - 7 * 60 * 60 * 1000
  );

  const nextYearStart = new Date(
    Date.UTC(currentYear + 1, 0, 1) - 7 * 60 * 60 * 1000
  );

  // Lấy dữ liệu biểu đồ tăng trưởng:
  // Người dùng, hóa đơn và nhóm được tạo trong năm hiện tại
  const [users, bills, groups] = await Promise.all([
    prisma.user.findMany({
      where: {
        createdAt: {
          gte: yearStart,
          lt: nextYearStart,
        },
      },
      select: {
        createdAt: true,
      },
    }),

    prisma.bill.findMany({
      where: {
        created_at: {
          gte: yearStart,
          lt: nextYearStart,
        },
      },
      select: {
        created_at: true,
      },
    }),

    prisma.group.findMany({
      where: {
        created_at: {
          gte: yearStart,
          lt: nextYearStart,
        },
      },
      select: {
        created_at: true,
      },
    }),
  ]);

  // Lấy các hoạt động mới nhất trên hệ thống
  const [
    recentUsers,
    recentGroups,
    recentBills,
    recentMessages,
  ] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 7,
      select: {
        id: true,
        hodem: true,
        tenlot: true,
        ten: true,
        createdAt: true,
      },
    }),

    prisma.group.findMany({
      orderBy: { created_at: "desc" },
      take: 7,
      select: {
        id: true,
        name: true,
        created_at: true,
        creator: {
          select: {
            hodem: true,
            tenlot: true,
            ten: true,
          },
        },
      },
    }),

    prisma.bill.findMany({
      orderBy: { created_at: "desc" },
      take: 7,
      select: {
        id: true,
        title: true,
        created_at: true,
        creator: {
          select: {
            hodem: true,
            tenlot: true,
            ten: true,
          },
        },
        group: {
          select: {
            name: true,
          },
        },
      },
    }),

    prisma.chatMessage.findMany({
      orderBy: { created_at: "desc" },
      take: 7,
      select: {
        id: true,
        message: true,
        created_at: true,
        user: {
          select: {
            hodem: true,
            tenlot: true,
            ten: true,
          },
        },
        group: {
          select: {
            name: true,
          },
        },
      },
    }),
  ]);

  // Khởi tạo dữ liệu cho toàn bộ ngày trong năm
  const dailyStats = new Map<
    string,
    {
      users: number;
      bills: number;
      groups: number;
    }
  >();

  const daysInYear =
    new Date(Date.UTC(currentYear + 1, 0, 1)).getTime() -
    new Date(Date.UTC(currentYear, 0, 1)).getTime();

  const totalDays = daysInYear / (24 * 60 * 60 * 1000);

  for (let day = 0; day < totalDays; day++) {
    const date = new Date(Date.UTC(currentYear, 0, day + 1));

    const key = [
      currentYear,
      String(date.getUTCMonth() + 1).padStart(2, "0"),
      String(date.getUTCDate()).padStart(2, "0"),
    ].join("-");

    dailyStats.set(key, {
      users: 0,
      bills: 0,
      groups: 0,
    });
  }

  // Đếm người dùng được tạo mỗi ngày
  for (const user of users) {
    const key = getVietnamDateKey(user.createdAt);
    const item = dailyStats.get(key);

    if (item) {
      item.users++;
    }
  }

  // Đếm hóa đơn được tạo và lưu vào database mỗi ngày
  for (const bill of bills) {
    const key = getVietnamDateKey(bill.created_at);
    const item = dailyStats.get(key);

    if (item) {
      item.bills++;
    }
  }

  // Đếm nhóm được tạo mỗi ngày
  for (const group of groups) {
    const key = getVietnamDateKey(group.created_at);
    const item = dailyStats.get(key);

    if (item) {
      item.groups++;
    }
  }

  // Chuyển dữ liệu sang mảng để truyền cho Client Component
  const chartData = Array.from(dailyStats.entries()).map(
    ([date, values]) => ({
      date,
      ...values,
    })
  );

  // Tổng hợp các hoạt động gần đây
  const activities: AdminActivity[] = [
    ...recentUsers.map((user) => ({
      id: `user-${user.id}`,
      type: "user" as const,
      title: "Thành viên mới đăng ký",
      description: `${getDisplayName(user)} vừa tham gia hệ thống.`,
      createdAt: user.createdAt,
    })),

    ...recentGroups.map((group) => ({
      id: `group-${group.id}`,
      type: "group" as const,
      title: "Nhóm mới được tạo",
      description: `${getDisplayName(group.creator)} đã tạo nhóm "${group.name}".`,
      createdAt: group.created_at,
    })),

    ...recentBills.map((bill) => ({
      id: `bill-${bill.id}`,
      type: "bill" as const,
      title: "Hóa đơn mới được tạo",
      description: `${getDisplayName(bill.creator)} đã tạo hóa đơn "${bill.title?.trim() || "Chưa đặt tên"}"${bill.group ? ` trong nhóm "${bill.group.name}"` : ""}.`,
      createdAt: bill.created_at,
    })),

    ...recentMessages.map((message) => ({
      id: `message-${message.id}`,
      type: "message" as const,
      title: "Tin nhắn mới trong nhóm",
      description: `${getDisplayName(message.user)} trong nhóm "${message.group.name}": ${message.message}`,
      createdAt: message.created_at,
    })),
  ]
    .sort(
      (a, b) =>
        b.createdAt.getTime() - a.createdAt.getTime()
    )
    .slice(0, 7);

  return (
    <main className="mx-auto max-w-7xl px-6 py-8 lg:px-10">
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">

        {/* CỘT TRÁI: LỜI CHÀO + BIỂU ĐỒ */}
        <div className="flex flex-col gap-5 lg:col-span-7">

          {/* Khung chào Admin */}
          <section className="hud-card flex flex-col justify-between rounded-3xl p-6">
            <div>
              <div className="flex flex-col gap-2">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--primary)]">
                  <AdminIcon name="admin" size={15} />
                  {greeting}
                </span>

                <div className="text-xs text-[var(--text-muted)]">
                  <span className="capitalize">{currentDate}</span>
                </div>
              </div>

              <h1 className="mt-4 max-w-xl text-2xl font-bold leading-snug tracking-tight sm:text-[26px]">
                Hoan nghênh đến với trang quản trị
              </h1>

              <p className="mt-2.5 max-w-lg text-sm leading-6 text-[var(--text-muted)]">
                Theo dõi hoạt động, quản lý người dùng, nhóm và hóa đơn trên
                hệ thống Easy Sharing Bills.
              </p>
            </div>

            {/* Các nút truy cập nhanh */}
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                href="/admin/users"
                className="inline-flex items-center gap-2 rounded-full [background:var(--button-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--button-primary-text)] transition hover:opacity-90"
              >
                <AdminIcon name="users" size={17} />
                Quản lý người dùng
              </Link>

              <Link
                href="/admin/groups"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--button-secondary)] px-5 py-2.5 text-sm font-semibold text-[var(--button-secondary-text)] transition hover:border-[var(--border-strong)]"
              >
                <AdminIcon name="groups" size={17} />
                Quản lý nhóm
              </Link>

              <Link
                href="/admin/bills"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-5 py-2.5 text-sm font-semibold transition hover:border-[var(--border-strong)]"
              >
                <AdminIcon name="bills" size={17} />
                Quản lý hóa đơn
              </Link>
            </div>
          </section>

          {/* Biểu đồ tăng trưởng */}
          <AdminGrowthChart
            data={chartData}
            year={currentYear}
          />
        </div>

        {/* CỘT PHẢI: THỜI TIẾT + HOẠT ĐỘNG GẦN ĐÂY */}
        <div className="flex flex-col gap-5 lg:col-span-5">

          {/* Weather Widget */}
          <div className="min-h-0">
            <WeatherWidget />
          </div>

          {/* Hoạt động gần đây */}
          <AdminRecentActivities activities={activities} />
        </div>
      </div>
    </main>
  );
}