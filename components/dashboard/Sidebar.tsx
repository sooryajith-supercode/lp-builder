"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Blocks,
  ChevronDown,
  FileText,
  Globe,
  Home,
  Image as ImageIcon,
  PanelLeft,
  Settings,
  Sparkles,
  Type,
} from "lucide-react";

const NAV = [
  { href: "/", label: "Overview", icon: Home },
  { href: "/website", label: "Website details", icon: Globe },
  { href: "/pages", label: "Pages", icon: FileText },
  { href: "/blocks", label: "Blocks", icon: Blocks },
  { href: "/typography", label: "Typography", icon: Type },
  { href: "/media", label: "Media", icon: ImageIcon, soon: true },
];

export function Sidebar({ companyName }: { companyName: string }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <aside
      className={`flex shrink-0 flex-col bg-navy text-white transition-[width] duration-200 ${
        collapsed ? "w-[72px]" : "w-[276px]"
      } max-md:w-[72px]`}
    >
      {/* Brand row */}
      <div className="flex h-[72px] items-center gap-2.5 px-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gold">
          <Sparkles className="h-5 w-5" aria-hidden />
        </span>
        {!collapsed && (
          <div className="flex min-w-0 flex-1 items-center gap-2 max-md:hidden">
            <span className="truncate text-[17px] font-semibold">Page Builder</span>
            <span className="rounded-md border border-gold-300/60 px-1.5 py-0.5 text-[11px] font-medium text-gold-300">
              Beta
            </span>
          </div>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="ml-auto hidden h-8 w-8 place-items-center rounded-md text-white/70 hover:bg-white/10 hover:text-white md:grid"
        >
          <PanelLeft className="h-[18px] w-[18px]" />
        </button>
      </div>

      {/* Nav */}
      <nav className="mt-3 flex flex-1 flex-col gap-1 px-3">
        {NAV.map(({ href, label, icon: Icon, soon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={soon ? "#" : href}
              aria-current={active ? "page" : undefined}
              title={collapsed ? label : undefined}
              className={`relative flex h-11 items-center gap-3 rounded-lg px-3 text-[15px] transition-colors ${
                active ? "bg-white/10 font-medium text-white" : "text-white/75 hover:bg-white/5 hover:text-white"
              } ${soon ? "cursor-not-allowed opacity-60" : ""}`}
            >
              {active && <span className="absolute left-0 top-2 h-7 w-[3px] rounded-r bg-gold" aria-hidden />}
              <Icon className="h-5 w-5 shrink-0" aria-hidden />
              {!collapsed && <span className="truncate max-md:hidden">{label}</span>}
              {!collapsed && soon && (
                <span className="ml-auto text-[11px] text-gold-300 max-md:hidden">Soon</span>
              )}
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => setSettingsOpen((o) => !o)}
          aria-expanded={settingsOpen}
          className="flex h-11 items-center gap-3 rounded-lg px-3 text-[15px] text-white/75 hover:bg-white/5 hover:text-white"
        >
          <Settings className="h-5 w-5 shrink-0" aria-hidden />
          {!collapsed && <span className="max-md:hidden">Settings</span>}
          {!collapsed && (
            <ChevronDown
              className={`ml-auto h-4 w-4 transition-transform max-md:hidden ${settingsOpen ? "rotate-180" : ""}`}
              aria-hidden
            />
          )}
        </button>
        {settingsOpen && !collapsed && (
          <div className="ml-11 flex flex-col gap-1 text-sm text-white/70 max-md:hidden">
            <span className="py-1.5">Domains (soon)</span>
            <span className="py-1.5">Team (soon)</span>
            <span className="py-1.5">API keys (soon)</span>
          </div>
        )}
      </nav>

      {/* Workspace */}
      <div className="flex items-center gap-2.5 border-t border-white/10 px-4 py-4">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold text-sm font-semibold">
          {(companyName || "W").charAt(0).toUpperCase()}
        </span>
        {!collapsed && (
          <span className="truncate text-sm font-semibold uppercase tracking-wide max-md:hidden">
            {companyName || "Your workspace"}
          </span>
        )}
      </div>
    </aside>
  );
}
