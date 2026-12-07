"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  latestThoughtText,
  type LeverExploration,
} from "../../src/domain/lever";
import { explorationStage } from "./FootprintView";
import {
  IconClose,
  IconCompass,
  IconCopy,
  IconMountain,
  IconSearch,
} from "./Icons";

type PaletteItem =
  | {
      kind: "exploration";
      id: string;
      title: string;
      subtitle: string;
      stage: "kanshan" | "jinshan" | "chushan";
      exp: LeverExploration;
    }
  | {
      kind: "action";
      id: string;
      title: string;
      subtitle: string;
      actionKey:
        | "home_hot"
        | "home_discover"
        | "footprint"
        | "random_mountain"
        | "export_all";
    };

type Props = {
  open: boolean;
  explorations: LeverExploration[];
  canPickRandom: boolean;
  onClose: () => void;
  onOpenExploration: (id: string) => void;
  onAction: (
    actionKey:
      | "home_hot"
      | "home_discover"
      | "footprint"
      | "random_mountain"
      | "export_all",
  ) => void;
};

function stageBadge(stage: "kanshan" | "jinshan" | "chushan"): string {
  if (stage === "chushan") return "已出山";
  if (stage === "jinshan") return "已进山";
  return "看山中";
}

export default function CommandPalette({
  open,
  explorations,
  canPickRandom,
  onClose,
  onOpenExploration,
  onAction,
}: Props) {
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIdx(0);
    const raf = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [open]);

  const items: PaletteItem[] = useMemo(() => {
    const q = query.trim().toLowerCase();

    const quickActions: PaletteItem[] = [
      {
        kind: "action",
        id: "act:hot",
        title: "逛知乎热榜",
        subtitle: "回到首页查看实时知乎热榜问题",
        actionKey: "home_hot",
      },
      {
        kind: "action",
        id: "act:discover",
        title: "逛知乎发现",
        subtitle: "按生活、职场、理财、科技等主题漫游",
        actionKey: "home_discover",
      },
      {
        kind: "action",
        id: "act:footprint",
        title: "打开我的足迹",
        subtitle: `查看全部 ${explorations.length} 座山的想法演进与延伸轨迹`,
        actionKey: "footprint",
      },
      ...(canPickRandom
        ? [
            {
              kind: "action" as const,
              id: "act:random",
              title: "随便挑一座山进去看",
              subtitle: "从未爬过的知乎问题中随机开启一座山",
              actionKey: "random_mountain" as const,
            },
          ]
        : []),
      ...(explorations.length > 0
        ? [
            {
              kind: "action" as const,
              id: "act:export",
              title: "导出全部思考笔记 (.md)",
              subtitle: "打包下载所有山路演进、追问与出山试答",
              actionKey: "export_all" as const,
            },
          ]
        : []),
    ];

    const mountainItems: PaletteItem[] = explorations.map((exp) => {
      const thought = latestThoughtText(exp);
      return {
        kind: "exploration",
        id: `exp:${exp.id}`,
        title: exp.questionTitle,
        subtitle: thought
          ? `我的想法：${thought.slice(0, 44)}${thought.length > 44 ? "…" : ""}`
          : exp.domainHint || "知乎问题",
        stage: explorationStage(exp),
        exp,
      };
    });

    if (!q) {
      return [...mountainItems.slice(0, 6), ...quickActions];
    }

    const matches = (text: string) => text.toLowerCase().includes(q);
    const filteredMountains = mountainItems.filter(
      (item) =>
        item.kind === "exploration" &&
        (matches(item.title) ||
          matches(item.subtitle) ||
          matches(item.exp.domainHint || "")),
    );
    const filteredActions = quickActions.filter(
      (item) => matches(item.title) || matches(item.subtitle),
    );
    return [...filteredMountains.slice(0, 8), ...filteredActions];
  }, [query, explorations, canPickRandom]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, open]);

  if (!open) return null;

  function triggerItem(item: PaletteItem) {
    onClose();
    if (item.kind === "exploration") {
      onOpenExploration(item.exp.id);
    } else {
      onAction(item.actionKey);
    }
  }

  return (
    <div
      className="js-cmd-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="js-cmd-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="快速跳转与命令面板"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            onClose();
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIdx((i) => (items.length ? (i + 1) % items.length : 0));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIdx((i) =>
              items.length ? (i - 1 + items.length) % items.length : 0,
            );
          } else if (e.key === "Enter" && items[activeIdx]) {
            e.preventDefault();
            triggerItem(items[activeIdx]);
          }
        }}
      >
        <div className="js-cmd-search-row">
          <IconSearch size={16} />
          <input
            ref={inputRef}
            type="text"
            className="js-cmd-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索已爬过的山、你的想法，或快捷操作……"
            aria-label="搜索命令或足迹"
          />
          <button
            type="button"
            className="js-nav-clear-btn"
            aria-label="关闭命令面板"
            onClick={onClose}
          >
            <IconClose size={14} />
          </button>
        </div>

        <div className="js-cmd-list" role="listbox">
          {items.length === 0 ? (
            <p className="js-cmd-empty">
              没有找到匹配的问题或指令，换个关键词试试。
            </p>
          ) : (
            items.map((item, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={`js-cmd-item ${active ? "is-active" : ""}`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => triggerItem(item)}
                >
                  <span className="js-cmd-icon" aria-hidden="true">
                    {item.kind === "exploration" ? (
                      <IconMountain size={15} />
                    ) : item.actionKey === "export_all" ? (
                      <IconCopy size={14} />
                    ) : (
                      <IconCompass size={15} />
                    )}
                  </span>
                  <span className="js-cmd-body">
                    <span className="js-cmd-title">{item.title}</span>
                    <span className="js-cmd-sub">{item.subtitle}</span>
                  </span>
                  {item.kind === "exploration" && (
                    <span className={`js-stage-chip is-${item.stage}`}>
                      {stageBadge(item.stage)}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="js-cmd-footer">
          <span>↑↓ 切换</span>
          <span>Enter 进入</span>
          <span>Esc 关闭</span>
        </div>
      </div>
    </div>
  );
}
