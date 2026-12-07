import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Background from "@/components/Background";
import SakugaToggleLoader from "@/components/SakugaToggleLoader";
import { THEME_INIT_SCRIPT } from "@/lib/theme";

const montserrat = Montserrat({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "600", "700"],
  display: "swap",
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
      <head>
        {/* Restore the saved theme before the browser paints the page. */}
        <script id="theme-init">{THEME_INIT_SCRIPT}</script>
      </head>
      <body
        className={`${montserrat.className} relative min-h-screen bg-[var(--background)] text-[var(--text)]`}
      >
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