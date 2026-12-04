"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Columns2, Filter, Globe, MoreHorizontal } from "lucide-react";

export function Tabs({
  tabs,
  active,
  onChange,
  right,
}: {
  tabs: { id: string; label: string; count?: number }[];
  active: string;
  onChange: (id: string) => void;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-6 md:px-8">
      <div role="tablist" className="flex gap-8">
        {tabs.map((t) => {
          const on = t.id === active;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={on}
              onClick={() => onChange(t.id)}
              className={`relative h-14 text-[15px] transition-colors ${
                on ? "font-medium text-navy" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {t.label}
              {typeof t.count === "number" && <span className="ml-1.5 text-xs text-slate-400">{t.count}</span>}
              {on && <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-t bg-gold" />}
            </button>
          );
        })}
      </div>
      <div className="ml-auto flex items-center gap-1 py-2">
        {right}
        <button type="button" className="icon-btn" aria-label="Filter">
          <Filter className="h-[18px] w-[18px]" />
        </button>
        <button type="button" className="icon-btn" aria-label="Choose columns">
          <Columns2 className="h-[18px] w-[18px]" />
        </button>
        <button type="button" className="icon-btn" aria-label="More options">
          <MoreHorizontal className="h-[18px] w-[18px]" />
        </button>
      </div>
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
        checked ? "bg-navy" : "bg-slate-300"
      }`}
    >
      <span
        className={`inline-block h-[18px] w-[18px] rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-[23px]" : "translate-x-[3px]"
        }`}
      />
    </button>
  );
}

export function StatusDot({ status }: { status: "published" | "draft" | "global" | "local" }) {
  const map = {
    published: { dot: "bg-emerald-500", text: "Published" },
    draft: { dot: "bg-slate-400", text: "Draft" },
    global: { dot: "bg-gold", text: "On every page" },
    local: { dot: "bg-slate-400", text: "Manual" },
  }[status];
  return (
    <span className="inline-flex items-center gap-2 text-[15px] text-slate-800">
      <span className={`h-2.5 w-2.5 rounded-full ${map.dot}`} aria-hidden />
      {map.text}
    </span>
  );
}

export function TableFooter({ total, label }: { total: number; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-slate-200 px-6 py-3.5 text-[15px] md:px-8">
      <span className="font-medium text-slate-800">{label ?? "Totals"}</span>
      <span className="inline-flex items-center gap-2 text-slate-700">
        <Globe className="h-4 w-4" aria-hidden /> Timezone: India Standard Time
      </span>
      <div className="ml-auto flex items-center gap-4 text-slate-600">
        <span>{total === 0 ? "0 of 0" : `1–${total} of ${total}`}</span>
        <div className="flex gap-2">
          <button type="button" className="icon-btn border border-slate-200" aria-label="Previous page" disabled>
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" className="icon-btn border border-slate-200" aria-label="Next page" disabled>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: { href?: string; label: string; onClick?: () => void };
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-24 text-center">
      <p className="text-lg font-medium text-navy">{title}</p>
      <p className="max-w-sm text-sm text-slate-500">{text}</p>
      {action &&
        (action.href ? (
          <Link href={action.href} className="btn btn-primary mt-2">
            {action.label}
          </Link>
        ) : (
          <button type="button" onClick={action.onClick} className="btn btn-primary mt-2">
            {action.label}
          </button>
        ))}
    </div>
  );
}

export function timeAgo(iso: string) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
