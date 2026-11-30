import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Become · 把好奇变成能力",
  description: "从一个问题出发，练习、独立表达，留下看得见的成长。",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
