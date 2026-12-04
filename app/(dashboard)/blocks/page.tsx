import { Suspense } from "react";
import { Topbar } from "@/components/dashboard/Topbar";
import { BlocksTable } from "@/components/dashboard/BlocksTable";
import { readDB } from "@/lib/db";

export default async function BlocksPage() {
  const db = await readDB();
  // How many pages use each block (via block_ref), for the "Used on" column.
  const usage: Record<string, number> = {};
  const walk = (nodes: { type: string; blockId?: string; children?: unknown[] }[], seen: Set<string>) => {
    for (const n of nodes) {
      if (n.type === "block_ref" && n.blockId) seen.add(n.blockId);
      if (n.children) walk(n.children as never, seen);
    }
  };
  for (const p of db.pages) {
    const seen = new Set<string>();
    walk(p.draft, seen);
    seen.forEach((id) => (usage[id] = (usage[id] ?? 0) + 1));
  }
  return (
    <>
      <Topbar title="Blocks" />
      <Suspense>
        <BlocksTable initialBlocks={db.blocks} usage={usage} pageCount={db.pages.length} />
      </Suspense>
    </>
  );
}
