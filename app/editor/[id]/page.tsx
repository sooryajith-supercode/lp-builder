import { notFound } from "next/navigation";
import { Editor } from "@/components/editor/Editor";
import { readDB } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function EditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ source?: string }>;
}) {
  const { id } = await params;
  const { source } = await searchParams;
  const db = await readDB();

  if (id.startsWith("blk_")) {
    const block = db.blocks.find((b) => b.id === id);
    if (!block) notFound();
    return (
      <Editor
        kind="block"
        doc={{ id: block.id, name: block.name, tree: block.tree, block }}
        typography={db.typography}
        blocks={db.blocks.filter((b) => b.id !== id)}
      />
    );
  }

  const page = db.pages.find((p) => p.id === id);
  if (!page) notFound();
  return (
    <Editor
      kind="page"
      doc={{ id: page.id, name: page.name, tree: page.draft, page }}
      typography={db.typography}
      blocks={db.blocks}
      source={source === "url" || source === "doc" ? source : undefined}
    />
  );
}
