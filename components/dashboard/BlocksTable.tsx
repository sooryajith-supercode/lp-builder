"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import type { Block } from "@/lib/types";
import { EmptyState, StatusDot, Switch, TableFooter, Tabs, timeAgo } from "./ui";

export function BlocksTable({
  initialBlocks,
  usage,
  pageCount,
}: {
  initialBlocks: Block[];
  usage: Record<string, number>;
  pageCount: number;
}) {
  const [blocks, setBlocks] = useState(initialBlocks);
  const [tab, setTab] = useState("all");
  const router = useRouter();
  const params = useSearchParams();
  const creating = useRef(false);

  async function createBlock() {
    const res = await fetch("/api/blocks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "New block" }),
    });
    const b = await res.json();
    router.push(`/editor/${b.id}`);
  }

  // Create menu → "New block" lands here with ?new=1
  useEffect(() => {
    if (params.get("new") === "1" && !creating.current) {
      creating.current = true;
      createBlock();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const rows = useMemo(
    () => (tab === "all" ? blocks : blocks.filter((b) => (tab === "global" ? b.global : !b.global))),
    [blocks, tab]
  );

  async function setGlobal(b: Block, global: boolean) {
    const res = await fetch(`/api/blocks/${b.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ global }),
    });
    const next = await res.json();
    setBlocks((bs) => bs.map((x) => (x.id === b.id ? next : x)));
  }

  async function remove(b: Block) {
    if (!confirm(`Delete the "${b.name}" block? Pages that use it will no longer show it.`)) return;
    await fetch(`/api/blocks/${b.id}`, { method: "DELETE" });
    setBlocks((bs) => bs.filter((x) => x.id !== b.id));
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: "all", label: "All blocks", count: blocks.length },
          { id: "global", label: "On every page", count: blocks.filter((b) => b.global).length },
          { id: "manual", label: "Manual", count: blocks.filter((b) => !b.global).length },
        ]}
        right={
          <button type="button" onClick={createBlock} className="btn btn-outline mr-2 h-9">
            New block
          </button>
        }
      />
      <div className="min-h-0 flex-1 overflow-auto">
        {rows.length === 0 ? (
          <EmptyState
            title="No blocks here"
            text="Blocks are reusable pieces like a navbar or footer. Build one by typing what you want."
            action={{ label: "Create a block", onClick: createBlock }}
          />
        ) : (
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-slate-50 text-[15px] text-slate-600">
              <tr className="border-b border-slate-200">
                <th className="w-32 py-4 pl-6 font-normal md:pl-8">Every page</th>
                <th className="px-3 font-normal">Name</th>
                <th className="border-l border-slate-200 px-6 font-normal">Status</th>
                <th className="px-3 font-normal">Type</th>
                <th className="px-3 font-normal">Position</th>
                <th className="px-3 font-normal">Actions</th>
                <th className="px-3 font-normal">Last edited</th>
                <th className="pr-8 text-right font-normal">Used on</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id} className="border-b border-slate-200 hover:bg-slate-50/60">
                  <td className="py-5 pl-6 md:pl-8">
                    <Switch checked={b.global} onChange={(v) => setGlobal(b, v)} label={`Show ${b.name} on every page`} />
                  </td>
                  <td className="px-3">
                    <Link href={`/editor/${b.id}`} className="text-[15px] text-slate-900 hover:text-navy hover:underline">
                      {b.name}
                    </Link>
                  </td>
                  <td className="border-l border-slate-200 px-6">
                    <StatusDot status={b.global ? "global" : "local"} />
                  </td>
                  <td className="px-3 text-[15px] capitalize text-slate-800">{b.type}</td>
                  <td className="px-3 text-[15px] capitalize text-slate-800">{b.position}</td>
                  <td className="px-3">
                    <div className="flex items-center gap-1">
                      <Link href={`/editor/${b.id}`} className="icon-btn h-9 w-9" aria-label="Edit" title="Edit">
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <button type="button" onClick={() => remove(b)} className="icon-btn h-9 w-9 hover:text-red-700" aria-label="Delete" title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                  <td className="px-3 text-[15px] text-slate-700">{timeAgo(b.updatedAt)}</td>
                  <td className="pr-8 text-right text-[15px] tabular-nums text-slate-800">
                    {b.global ? `All ${pageCount}` : usage[b.id] ?? 0} {b.global || (usage[b.id] ?? 0) !== 1 ? "pages" : "page"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <TableFooter total={rows.length} label="Show totals" />
    </div>
  );
}
