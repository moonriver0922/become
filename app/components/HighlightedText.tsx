"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import {
  lookupGlossaryTerm,
  type GlossaryEntry,
} from "../../src/domain/glossary";

export function GlossaryTermChip({
  label,
  entry,
}: {
  label: string;
  entry: GlossaryEntry;
}) {
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<"top" | "bottom">("top");
  const anchorRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (anchorRef.current && !anchorRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function toggle(e: React.MouseEvent | React.KeyboardEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!open && anchorRef.current) {
      const rect = anchorRef.current.getBoundingClientRect();
      setPlacement(rect.top < 250 ? "bottom" : "top");
    }
    setOpen((v) => !v);
  }

  return (
    <span className="kw-term-anchor" ref={anchorRef}>
      <span
        role="button"
        tabIndex={0}
        className={"kw-term-trigger" + (open ? " is-open" : "")}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={`点击查看「${entry.term}」解释`}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") toggle(e);
        }}
      >
        <mark className="kw-pill">{label}</mark>
      </span>
      {open && (
        <span
          className={"kw-popover pos-" + placement}
          role="dialog"
          aria-label={`${entry.term} 术语解释`}
          onClick={(e) => e.stopPropagation()}
        >
          <span className="kw-popover-head">
            <span className="kw-popover-title">
              <strong>{entry.term}</strong>
              <span className="kw-popover-en">{entry.en}</span>
            </span>
            <span
              role="button"
              tabIndex={0}
              className="kw-popover-close"
              aria-label="关闭解释卡片"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setOpen(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.stopPropagation();
                  setOpen(false);
                }
              }}
            >
              ×
            </span>
          </span>
          <span className="kw-popover-brief">{entry.brief}</span>
          <span className="kw-popover-example">{entry.example}</span>
          <a
            className="kw-popover-link"
            href={entry.wikiUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
          >
            {entry.wikiLabel || "在维基百科查看完整词条"} ↗
          </a>
        </span>
      )}
    </span>
  );
}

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
          const label = part.slice(1, -1);
          const entry = lookupGlossaryTerm(label);
          if (entry) {
            return <GlossaryTermChip key={i} label={label} entry={entry} />;
          }
          return (
            <mark key={i} className="kw-pill">
              {label}
            </mark>
          );
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </span>
  );
}
