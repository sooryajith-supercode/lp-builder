"use client";

import { ArrowDown, ArrowUp, ChevronRight, Trash2 } from "lucide-react";
import type { Block, PageNode } from "@/lib/types";
import { nodeLabel } from "@/lib/tree";

export function TreePanel({
  title,
  tree,
  blocks,
  selectedId,
  onSelect,
  onDelete,
  onMove,
}: {
  title: string;
  tree: PageNode[];
  blocks: Block[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onDelete: (id: string) => void;
  onMove: (id: string, dir: -1 | 1) => void;
}) {
  return (
    <aside className="flex w-[280px] shrink-0 flex-col border-r border-slate-200 bg-slate-50/60 max-lg:hidden">
      <button
        type="button"
        onClick={() => onSelect(null)}
        className={`flex h-12 items-center gap-2 border-b border-slate-200 px-4 text-left text-sm font-medium ${
          selectedId === null ? "text-navy" : "text-slate-700"
        }`}
      >
        <span className="truncate">&lt;{title}&gt;</span>
      </button>
      <div className="flex-1 overflow-y-auto px-2 py-3">
        {tree.length === 0 ? (
          <p className="px-3 py-6 text-sm text-slate-500">
            Nothing here yet. Describe what you want in the chat on the right.
          </p>
        ) : (
          <ul className="space-y-0.5">
            {tree.map((n) => (
              <TreeItem
                key={n.id}
                node={n}
                depth={0}
                blocks={blocks}
                selectedId={selectedId}
                onSelect={onSelect}
                topLevel
              />
            ))}
          </ul>
        )}
      </div>
      {selectedId && (
        <div className="flex items-center gap-1 border-t border-slate-200 px-3 py-2">
          <button type="button" className="icon-btn h-9 w-9" aria-label="Move up" onClick={() => onMove(selectedId, -1)}>
            <ArrowUp className="h-4 w-4" />
          </button>
          <button type="button" className="icon-btn h-9 w-9" aria-label="Move down" onClick={() => onMove(selectedId, 1)}>
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            className="btn btn-ghost ml-auto h-9 text-red-700"
            onClick={() => onDelete(selectedId)}
          >
            <Trash2 className="h-4 w-4" /> Remove
          </button>
        </div>
      )}
    </aside>
  );
}

function TreeItem({
  node,
  depth,
  blocks,
  selectedId,
  onSelect,
  topLevel,
}: {
  node: PageNode;
  depth: number;
  blocks: Block[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  topLevel?: boolean;
}) {
  const active = node.id === selectedId;
  const preview =
    node.type === "block_ref"
      ? blocks.find((b) => b.id === node.blockId)?.name ?? "missing block"
      : node.text ?? (node.type === "image" ? node.alt : undefined);

  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(node.id)}
        style={{ paddingLeft: 10 + depth * 16 }}
        className={`flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-[13px] ${
          active ? "bg-navy text-white" : "text-slate-700 hover:bg-slate-200/60"
        }`}
      >
        {topLevel ? (
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${active ? "bg-gold-300" : "bg-gold"}`} aria-hidden />
        ) : (
          <ChevronRight className={`h-3 w-3 shrink-0 ${active ? "text-gold-300" : "text-slate-400"}`} aria-hidden />
        )}
        <span className={`shrink-0 font-mono ${topLevel ? "font-semibold" : ""}`}>{nodeLabel(node)}</span>
        {preview && <span className={`truncate ${active ? "text-white/70" : "text-slate-400"}`}>{preview}</span>}
      </button>
      {node.children && node.children.length > 0 && (
        <ul className="space-y-0.5">
          {node.children.map((c) => (
            <TreeItem key={c.id} node={c} depth={depth + 1} blocks={blocks} selectedId={selectedId} onSelect={onSelect} />
          ))}
        </ul>
      )}
    </li>
  );
}
