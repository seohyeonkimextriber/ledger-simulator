import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "원장 시뮬레이터 | Ledger Simulator",
  description: "트립스토어 원장 항목 시뮬레이션 + 정책 검증",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
