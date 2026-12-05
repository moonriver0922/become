"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import {
  lookupGlossaryTerm, exactGlossary, glossaryTokens,
  type GlossaryEntry,
} from "../../src/domain/glossary";

export function GlossaryTermChip({
  label,
  entry, neutral=false,
}: {
  neutral?:boolean;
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
          <span className="kw-popover-brief">{neutral ? (neutralDefinitions[entry.term] || entry.term+"的英文名称为 "+entry.en+"。") : entry.brief}</span>
          {!neutral && <span className="kw-popover-example">{entry.example}</span>}
          {!neutral && <a
            className="kw-popover-link"
            href={entry.wikiUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
          >
            {entry.wikiLabel || "在维基百科查看完整词条"} ↗
          </a>}
        </span>
      )}
    </span>
  );
}

const neutralDefinitions: Record<string, string> = {
  单日复位: "基金在每个交易日按约定重新设定杠杆目标。",
  波动率损耗: "多期收益逐期复合时，回报受到期间波动的影响。",
  "杠杆 ETF": "以一定倍数跟踪标的单期收益的交易所交易基金。",
  总市值: "特定时点公司已发行股票的市场价值总额。",
  所有权份额: "一个持有人在全部所有者权益中所占的比例。",
  拆股: "公司按比例将已有股份拆分为更多股份。",
  实际利率: "把物价变化考虑在内的利率。",
  真实购买力: "一笔钱在给定时点能换取的商品和服务数量。",
  利率风险: "市场利率变动带来的价值或收益变化。",
  久期: "描述债券现金流的时间分布或价格对利率敏感程度的指标，具体含义取决于口径。",
  IRR: "使一串现金流净现值等于零的折现率。",
  汇率敞口: "资产、负债或预期收付中受汇率变化影响的部分。",
  每股收益: "归属于普通股股东的利润按期间股份数折算的每股指标。",
  股本摊薄: "股份数量或潜在股份变化对现有每股权益或收益的影响。",
  除息: "股票从含本次派息权利转为不含该项权利的过程。",
  历史股息率: "按历史每股股息与所用股价计算的比率。",
  自由现金流:
    "企业经营产生的现金扣除必要资本支出后所余的金额，具体口径需要说明。",
  费率拖累: "收费对持有资产净回报的影响。",
  市盈率: "股价与相应每股收益的比率。",
  相关性: "两个变量随观察值共同变化的程度。",
  复利侵蚀: "费用或损失在多个计息期内对累积结果的影响。",
  存货: "企业持有以备出售或用于生产的商品和材料。",
  应收账款: "企业因销售商品或提供服务而有权向客户收取的款项。",
  经营现金流: "经营活动带来的现金及现金等价物流入和流出。",
  净利润: "企业一个报告期内确认的收入扣除有关成本、费用和税项后的结果。",
  权责发生制: "按收入与费用归属的会计期间确认和记录业务的一种会计基础。",
};
export default function HighlightedText({
  text,
  className, neutral=false,
}: {
  neutral?:boolean;
  text: string;
  className?: string;
}) {
  const parts = glossaryTokens(text);
  return (
    <span className={className}>
      {parts.map((part, i) => {
        if (part.startsWith("【") && part.endsWith("】") && part.length > 2) {
          const label = part.slice(1, -1);
          const entry = lookupGlossaryTerm(label);
          if (entry) {
            return <GlossaryTermChip key={i} label={label} entry={entry} neutral={neutral} />;
          }
          return (
            <mark key={i} className="kw-pill">
              {label}
            </mark>
          );
        }
        const entry = exactGlossary(part);
        return entry ? <GlossaryTermChip key={i} label={part} entry={entry} neutral={neutral}/> : <Fragment key={i}>{part}</Fragment>;
      })}
    </span>
  );
}
