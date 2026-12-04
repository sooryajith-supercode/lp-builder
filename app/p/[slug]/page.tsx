import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { readDB, updateDB } from "@/lib/db";
import { FontLinks, PageRenderer } from "@/components/renderer/PageRenderer";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const db = await readDB();
  const page = db.pages.find((p) => p.slug === slug && p.live && p.published);
  if (!page) return {};
  const firstP = findText(page.published ?? [], "p");
  return {
    title: `${page.name}${db.site.name ? ` | ${db.site.name}` : ""}`,
    description: firstP?.slice(0, 160),
  };
}

// The live, published version of a page.
export default async function PublishedPage({ params }: Props) {
  const { slug } = await params;
  const db = await readDB();
  const page = db.pages.find((p) => p.slug === slug);
  if (!page || !page.live || !page.published) notFound();

  // Very simple visit counter. Replace with real analytics later.
  await updateDB((d) => {
    const p = d.pages.find((x) => x.id === page.id);
    if (p) p.visits += 1;
  });

  return (
    <>
      <FontLinks typography={db.typography} />
      <PageRenderer tree={page.published} typography={db.typography} blocks={db.blocks} />
    </>
  );
}

function findText(nodes: { type: string; text?: string; children?: unknown[] }[], type: string): string | undefined {
  for (const n of nodes) {
    if (n.type === type && n.text) return n.text;
    const hit = n.children && findText(n.children as never, type);
    if (hit) return hit;
  }
}
