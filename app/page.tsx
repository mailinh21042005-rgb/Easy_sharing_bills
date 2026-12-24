"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Gamepad2, Receipt, Sparkles, Users } from "pulsoicon-react";
import { authClient } from "@/lib/auth-client";
import WeatherWidget from "@/components/WeatherWidget";
import SpendingChart from "@/components/SpendingChart";
import PaydayCountdown from "@/components/PaydayCountdown";
import FoodWheel from "@/components/FoodWheel";
import ReputationCard from "@/components/ReputationCard";

function getPersonalizedGreeting(name: string, hour: number): {
  badge: string;
  title: string;
  subtitle: string;
} {
  const displayName = name || "bạn";

  if (hour >= 5 && hour < 11) {
    return {
      badge: "Chào buổi sáng",
      title: `Sáng tốt lành nha ${displayName}, cà phê chưa nè?`,
      subtitle:
        "Khởi động ngày mới nhẹ nhàng — có kèo ăn sáng hay trà đá cứ để Share Money ghi hộ.",
    };
  }
  if (hour >= 11 && hour < 14) {
    return {
      badge: "Giờ nghỉ trưa",
      title: `Trưa rồi ${displayName} ơi, hôm nay ăn gì chưa?`,
      subtitle:
        "Nếu hội bạn vẫn đang đùn đẩy nhau chọn quán thì kéo xuống quay vòng quay chốt luôn đi!",
    };
  }
  if (hour >= 14 && hour < 18) {
    return {
      badge: "Buổi chiều năng lượng",
      title: `Chiều chill nha ${displayName}, làm ly trà sữa không?`,
      subtitle:
        "Đặt đồ uống chung với cả nhóm xong quét bill một phát là chia tiền chuẩn từng đồng.",
    };
  }
  if (hour >= 18 && hour < 22) {
    return {
      badge: "Buổi tối thư giãn",
      title: `Tối nay sao rồi ${displayName}, ví vẫn khỏe chứ?`,
      subtitle:
        "Xem lại tổng chi tiêu nhẹ một vòng rồi chốt kèo ăn tối cùng bạn bè nhé.",
    };
  }
  return {
    badge: "Đêm khuya thanh vắng",
    title: `Khuya rồi ${displayName} ơi, ngủ sớm kẻo đói lại đặt đồ ăn đêm!`,
    subtitle:
      "Còn thức thì ghé xem biểu đồ chi tiêu một xíu rồi đi ngủ sớm cho khỏe ví nha.",
  };
}

export default function HomePage() {
  const { data: session } = authClient.useSession();
  const userName = session?.user?.ten || session?.user?.name || "";
  const [nowInfo, setNowInfo] = useState({ hour: 10, dateLabel: "" });

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const now = new Date();
      setNowInfo({
        hour: now.getHours(),
        dateLabel: now.toLocaleDateString("vi-VN", {
          weekday: "long",
          day: "2-digit",
          month: "long",
        }),
      });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const greeting = getPersonalizedGreeting(userName, nowInfo.hour);

  return (
    <main className="mx-auto max-w-7xl px-6 py-8 lg:px-10">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* CỘT TRÁI (7 cột): Lời chào gọn + Biểu đồ tổng chi */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          <section className="hud-card flex flex-col justify-between rounded-3xl p-6">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--primary)]">
                  <Sparkles size={13} />
                  <span>{greeting.badge}</span>
                </span>
                {nowInfo.dateLabel && (
                  <span className="text-xs font-medium capitalize text-[var(--text-muted)]">
                    {nowInfo.dateLabel}
                  </span>
                )}
              </div>

              <h1 className="mt-4 max-w-xl text-2xl font-bold leading-snug tracking-tight text-[var(--text)] sm:text-[26px]">
                {greeting.title}
              </h1>
              <p className="mt-2.5 max-w-lg text-sm leading-6 text-[var(--text-muted)]">
                {greeting.subtitle}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                href="/scan-bill"
                className="inline-flex items-center gap-2 rounded-full [background:var(--button-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--button-primary-text)] shadow-[0_0_20px_var(--primary-soft)] transition hover:opacity-90"
              >
                <Receipt size={16} />
                <span>Quét bill ngay</span>
              </Link>

              <Link
                href="/groups"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--button-secondary)] px-5 py-2.5 text-sm font-semibold text-[var(--button-secondary-text)] transition hover:border-[var(--border-strong)]"
              >
                <Users size={16} />
                <span>Nhóm của tôi</span>
              </Link>

              <Link
                href="/minigames"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-5 py-2.5 text-sm font-semibold text-[var(--text)] transition hover:border-[var(--border-strong)]"
              >
                <Gamepad2 size={16} />
                <span>Minigame</span>
              </Link>
            </div>
          </section>

          <div className="flex-1">
            <SpendingChart />
          </div>
        </div>

        {/* CỘT PHẢI (5 cột): Thời tiết giãn dài xuống + Đếm ngược thu gọn */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <div>
            <ReputationCard />
          </div>
          
          <div className="flex-1">
            <WeatherWidget />
          </div>

          <div>
            <PaydayCountdown />
          </div>
        </div>

        {/* HÀNG DƯỚI (12 cột): Vòng quay Ăn gì / Ai trả tiền */}
        <div className="lg:col-span-12">
          <FoodWheel />
        </div>
      </div>
    </main>
  );
}