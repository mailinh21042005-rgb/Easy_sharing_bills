import Link from "next/link";
import GroupCard from "@/components/GroupCard";
import DebtCard from "@/components/DebtCard";
import ActivityItem from "@/components/ActivityItem";
import StatCard from "@/components/StatCard";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-7xl px-6 py-8 lg:px-10">
      {/* Welcome Banner */}
      <section className="hud-card mb-10 overflow-hidden rounded-[32px] px-7 py-8 md:px-10 md:py-10">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--primary-soft)] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              ✦ Tổng quan tài chính nhóm
            </p>
            <h1 className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-[var(--text)] md:text-4xl">
              Chào bạn, hôm nay chia tiền thật nhẹ nhàng nhé ✨
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-[var(--text-muted)]">
              Theo dõi các khoản chi tiêu, quét hóa đơn tự động và chốt công nợ
              với hội bạn chỉ trong vài giây.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              href="/scan-bill"
              className="rounded-full border border-[var(--border)] bg-[var(--button-secondary)] px-5 py-3 text-sm font-semibold text-[var(--button-secondary-text)] transition hover:border-[var(--border-strong)]"
            >
              🧾 Quét bill ngay
            </Link>
            <Link
              href="/groups"
              className="rounded-full [background:var(--button-primary)] px-6 py-3 text-sm font-semibold text-[var(--button-primary-text)] shadow-[0_0_20px_var(--primary-soft)] transition hover:opacity-90"
            >
              + Tạo nhóm mới
            </Link>
          </div>
        </div>
      </section>

      {/* Stat Cards */}
      <section className="mb-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon="💰"
          label="Tổng chi tháng này"
          value="₫2.450.000"
          subtext="Trên 3 nhóm hoạt động"
          tone="primary"
        />
        <StatCard
          icon="📈"
          label="Người khác nợ bạn"
          value="+₫780.000"
          subtext="Từ 2 thành viên"
          tone="success"
        />
        <StatCard
          icon="📉"
          label="Bạn đang nợ"
          value="-₫210.000"
          subtext="1 khoản cần tất toán"
          tone="danger"
        />
        <StatCard
          icon="👥"
          label="Nhóm đang tham gia"
          value="3 nhóm"
          subtext="12 giao dịch gần đây"
        />
      </section>

      {/* Active Groups */}
      <section className="mb-10">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-[var(--text)]">
            Nhóm hoạt động gần đây
          </h2>
          <Link
            href="/groups"
            className="text-sm font-semibold text-[var(--primary)] hover:underline"
          >
            Xem tất cả →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <GroupCard
            icon="🍲"
            name="Ăn lẩu cuối tuần"
            transactions={5}
            amount="₫1.250.000"
            members={["L", "N", "H", "T"]}
          />
          <GroupCard
            icon="🏕️"
            name="Chuyến đi Đà Lạt"
            transactions={8}
            amount="₫4.800.000"
            members={["L", "M", "K", "P", "A"]}
          />
          <GroupCard
            icon="☕"
            name="Cà phê & Đồ ăn vặt"
            transactions={4}
            amount="₫420.000"
            members={["L", "N", "Q"]}
          />
        </div>
      </section>

      {/* Debts & Recent Activity */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <h2 className="mb-5 text-xl font-semibold text-[var(--text)]">
            Công nợ cần xử lý
          </h2>
          <div className="space-y-4">
            <DebtCard
              name="Nọc"
              group="Ăn lẩu cuối tuần"
              amount="₫450.000"
              type="owed"
            />
            <DebtCard
              name="Nhi"
              group="Chuyến đi Đà Lạt"
              amount="₫330.000"
              type="owed"
            />
            <DebtCard
              name="Minh"
              group="Cà phê & Đồ ăn vặt"
              amount="₫210.000"
              type="owe"
            />
          </div>
        </div>

        <div className="lg:col-span-3">
          <h2 className="mb-5 text-xl font-semibold text-[var(--text)]">
            Hoạt động gần đây
          </h2>
          <div className="hud-card rounded-3xl px-6 py-2">
            <ActivityItem
              icon="🍜"
              name="Lẩu cuối tuần"
              person="Linh đã trả"
              date="Hôm nay"
              amount="₫600.000"
            />
            <ActivityItem
              icon="🛒"
              name="Hóa đơn siêu thị"
              person="Nọc đã trả"
              date="Hôm qua"
              amount="₫420.000"
            />
            <ActivityItem
              icon="☕"
              name="Cà phê và bánh"
              person="Nhi đã trả"
              date="16/10/2026"
              amount="₫120.000"
            />
          </div>
        </div>
      </section>
    </main>
  );
}