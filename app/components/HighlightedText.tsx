"use client";
import { Fragment } from "react";

export default function HighlightedText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const parts = text.split(/(【[^【】]{1,28}】)/g);
  return (
    <span className={className}>
      {parts.map((part, i) => {
        if (part.startsWith("【") && part.endsWith("】") && part.length > 2) {
          return (
            <mark key={i} className="kw-pill">
              {part.slice(1, -1)}
            </mark>
          );
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </span>
  );
}
