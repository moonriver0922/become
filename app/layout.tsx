import type { Metadata } from "next";
import "./jinshan.css";

export const metadata: Metadata = {
  title: "进山 · become — 看山无数次，不如亲自进山一次",
  description:
    "带着自己的想法走进知乎回答，对照观点分歧、随手亲自推演，再出山独立试答一道真实知乎新问题。",
  icons: {
    icon: "/logo.svg",
    shortcut: "/logo.svg",
    apple: "/logo.svg",
  },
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
