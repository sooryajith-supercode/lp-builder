"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Blocks, ChevronDown, FilePlus2, Link2, Plus, Search, Upload } from "lucide-react";

export function Topbar({ title }: { title: string }) {
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  async function newPage(source?: "url" | "doc") {
    setOpen(false);
    const res = await fetch("/api/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Untitled page" }),
    });
    const page = await res.json();
    router.push(`/editor/${page.id}${source ? `?source=${source}` : ""}`);
  }

  return (
    <header className="flex h-[72px] shrink-0 items-center gap-3 border-b border-slate-200 px-6 md:px-8">
      <h1 className="text-[22px] font-medium text-navy">{title}</h1>
      <div className="ml-auto flex items-center gap-2">
        {searching ? (
          <input
            autoFocus
            onBlur={() => setSearching(false)}
            placeholder="Search pages and blocks"
            className="input w-56 rounded-full"
          />
        ) : (
          <button type="button" className="icon-btn" aria-label="Search" onClick={() => setSearching(true)}>
            <Search className="h-5 w-5" />
          </button>
        )}
        <div className="relative" ref={ref}>
          <button
            type="button"
            className="btn btn-primary h-11 px-5"
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <Plus className="h-5 w-5" aria-hidden />
            Create
            <ChevronDown className="h-4 w-4" aria-hidden />
          </button>
          {open && (
            <div
              role="menu"
              className="absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
            >
              <MenuItem icon={FilePlus2} label="New page" hint="Describe it in chat" onClick={() => newPage()} />
              <MenuItem icon={Link2} label="Page from a URL" hint="Use an existing site" onClick={() => newPage("url")} />
              <MenuItem icon={Upload} label="Page from a document" hint="PDF or Word" onClick={() => newPage("doc")} />
              <div className="my-1 h-px bg-slate-100" />
              <Link
                role="menuitem"
                href="/blocks?new=1"
                onClick={() => setOpen(false)}
                className="flex items-start gap-3 rounded-lg px-3 py-2.5 hover:bg-gold-50"
              >
                <Blocks className="mt-0.5 h-[18px] w-[18px] text-gold" aria-hidden />
                <span>
                  <span className="block text-sm font-medium text-slate-900">New block</span>
                  <span className="block text-xs text-slate-500">Navbar, footer, anything reusable</span>
                </span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function MenuItem({
  icon: Icon,
  label,
  hint,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <button
      role="menuitem"
      type="button"
      onClick={onClick}
      className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-gold-50"
    >
      <Icon className="mt-0.5 h-[18px] w-[18px] text-gold" />
      <span>
        <span className="block text-sm font-medium text-slate-900">{label}</span>
        <span className="block text-xs text-slate-500">{hint}</span>
      </span>
    </button>
  );
}
