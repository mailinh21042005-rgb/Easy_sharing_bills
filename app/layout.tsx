import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Background from "@/components/Background";
import SakugaToggleLoader from "@/components/SakugaToggleLoader";
import ThemeInit from "@/components/ThemeInit";

const montserrat = Montserrat({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Share Money",
  description: "Theo dõi chi tiêu và chia tiền nhóm đơn giản",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body
        className={`${montserrat.className} relative min-h-screen bg-[var(--background)] text-[var(--text)]`}
      >
        <ThemeInit />
        <SakugaToggleLoader />
        <Background />

        <div className="relative z-10 pb-24 xl:pb-0">
          <Navbar />
          {children}
        </div>
      </body>
    </html>
  );
}