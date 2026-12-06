import type { Metadata } from "next";
import "./lever.css";

export const metadata: Metadata = {
  title: "become. · 从一个想问的问题，到一个能回答的问题",
  description:
    "以知乎真实问题与多元讨论为起点，通过一次低门槛的微实践，让知识真正变成你自己的理解与表达能力。",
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
