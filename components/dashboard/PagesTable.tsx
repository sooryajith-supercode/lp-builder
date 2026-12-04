"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, ExternalLink, Pencil, Trash2 } from "lucide-react";
import type { Page } from "@/lib/types";
import { EmptyState, StatusDot, Switch, TableFooter, Tabs, timeAgo } from "./ui";

export function PagesTable({ initialPages }: { initialPages: Page[] }) {
  const [pages, setPages] = useState(initialPages);
  const [tab, setTab] = useState("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState("");
  const router = useRouter();

  const rows = useMemo(
    () => (tab === "all" ? pages : pages.filter((p) => p.status === tab)),
    [pages, tab]
  );

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(""), 2200);
  };

  async function toggleLive(p: Page, live: boolean) {
    if (live && !p.published) {
      // Turning on a never-published page = publish it.
      const res = await fetch(`/api/pages/${p.id}/publish`, { method: "POST" });
      const next = await res.json();
      setPages((ps) => ps.map((x) => (x.id === p.id ? next : x)));
      flash("Page published");
      return;
    }
    const res = await fetch(`/api/pages/${p.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ live }),
    });
    const next = await res.json();
    setPages((ps) => ps.map((x) => (x.id === p.id ? next : x)));
    flash(live ? "Page is live" : "Page is offline");
  }

  async function remove(ids: string[]) {
    if (!confirm(`Delete ${ids.length === 1 ? "this page" : `${ids.length} pages`}? This can't be undone.`)) return;
    await Promise.all(ids.map((id) => fetch(`/api/pages/${id}`, { method: "DELETE" })));
    setPages((ps) => ps.filter((p) => !ids.includes(p.id)));
    setSelected(new Set());
    router.refresh();
  }

  async function duplicate(p: Page) {
    const res = await fetch("/api/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: `${p.name} (copy)`, type: p.type, draft: p.draft }),
    });
    const copy = await res.json();
    setPages((ps) => [copy, ...ps]);
    flash("Page duplicated");
  }

  async function createPage() {
    const res = await fetch("/api/pages", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const page = await res.json();
    router.push(`/editor/${page.id}`);
  }

  const allChecked = rows.length > 0 && rows.every((r) => selected.has(r.id));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "all", label: "All pages", count: pages.length },
          { id: "draft", label: "Drafts", count: pages.filter((p) => p.status === "draft").length },
          { id: "published", label: "Published", count: pages.filter((p) => p.status === "published").length },
        ]}
        right={
          selected.size > 0 ? (
            <button type="button" className="btn btn-ghost h-9 text-red-700" onClick={() => remove([...selected])}>
              <Trash2 className="h-4 w-4" /> Delete {selected.size}
            </button>
          ) : null
        }
      />

      <div className="min-h-0 flex-1 overflow-auto">
        {rows.length === 0 ? (
          <EmptyState
            title={tab === "all" ? "No pages yet" : `No ${tab} pages`}
            text="Describe the page you want, paste a link to an existing site, or upload a document. The AI builds it with your fonts and colours."
            action={{ label: "Create a page", onClick: createPage }}
          />
        ) : (
          <table className="w-full min-w-[960px] border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-slate-50 text-[15px] text-slate-600">
              <tr className="border-b border-slate-200">
                <th className="w-12 py-4 pl-6 md:pl-8">
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    checked={allChecked}
                    onChange={(e) => setSelected(e.target.checked ? new Set(rows.map((r) => r.id)) : new Set())}
                    className="h-5 w-5 accent-navy"
                  />
                </th>
                <th className="w-20 px-3 font-normal">Live</th>
                <th className="px-3 font-normal">Name</th>
                <th className="border-l border-slate-200 px-6 font-normal">Status</th>
                <th className="px-3 font-normal">Type</th>
                <th className="px-3 font-normal">Actions</th>
                <th className="px-3 font-normal">Last edited</th>
                <th className="pr-8 text-right font-normal">Visits</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-b border-slate-200 hover:bg-slate-50/60">
                  <td className="py-5 pl-6 md:pl-8">
                    <input
                      type="checkbox"
                      aria-label={`Select ${p.name}`}
                      checked={selected.has(p.id)}
                      onChange={(e) => {
                        const s = new Set(selected);
                        e.target.checked ? s.add(p.id) : s.delete(p.id);
                        setSelected(s);
                      }}
                      className="h-5 w-5 accent-navy"
                    />
                  </td>
                  <td className="px-3">
                    <Switch checked={p.live} onChange={(v) => toggleLive(p, v)} label={`${p.name} live`} />
                  </td>
                  <td className="max-w-[320px] px-3">
                    <Link href={`/editor/${p.id}`} className="block truncate text-[15px] text-slate-900 hover:text-navy hover:underline">
                      {p.name}
                    </Link>
                    <span className="block truncate text-xs text-slate-500">/p/{p.slug}</span>
                  </td>
                  <td className="border-l border-slate-200 px-6">
                    <StatusDot status={p.status} />
                  </td>
                  <td className="px-3 text-[15px] capitalize text-slate-800">{p.type.replace("-", " ")}</td>
                  <td className="px-3">
                    <div className="flex items-center gap-1">
                      <Link href={`/editor/${p.id}`} className="icon-btn h-9 w-9" aria-label="Edit" title="Edit">
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <a
                        href={`/preview/${p.id}?token=${p.previewToken}`}
                        target="_blank"
                        rel="noopener"
                        className="icon-btn h-9 w-9"
                        aria-label="Preview in new tab"
                        title="Preview"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                      <button type="button" onClick={() => duplicate(p)} className="icon-btn h-9 w-9" aria-label="Duplicate" title="Duplicate">
                        <Copy className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => remove([p.id])} className="icon-btn h-9 w-9 hover:text-red-700" aria-label="Delete" title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                  <td className="px-3 text-[15px] text-slate-700">{timeAgo(p.updatedAt)}</td>
                  <td className="pr-8 text-right text-[15px] tabular-nums text-slate-800">{p.visits}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <TableFooter total={rows.length} label="Show totals" />

      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-navy px-5 py-2.5 text-sm text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
