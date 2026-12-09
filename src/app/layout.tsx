import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ksir 卡路里长官 — 支付宝外卖控卡助手",
  description:
    "设定个人 BMI 与每月目标，本机脱敏解析支付宝账单与外卖套餐热量，生成激励战报与不挨饿平替方案。",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#F5F7FA",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-[#F5F7FA] text-[#0F172A] ksir-health-bg selection:bg-[#1677FF]/15 selection:text-[#0F172A]">
        {children}
      </body>
    </html>
  );
}
