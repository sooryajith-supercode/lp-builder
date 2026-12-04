import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { readDB } from "@/lib/db";
import { FontLinks, PageRenderer } from "@/components/renderer/PageRenderer";

export const dynamic = "force-dynamic";

// Drafts must never be indexed by search engines.
export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * WordPress-style draft preview, opened in a new tab:
 *   /preview/<pageId>?token=<previewToken>
 * Shows the latest SAVED draft. Anyone with the link can view it (share with clients).
 */
export default async function PreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { id } = await params;
  const { token } = await searchParams;
  const db = await readDB();
  const page = db.pages.find((p) => p.id === id);
  if (!page || !token || token !== page.previewToken) notFound();

  return (
    <>
      <title>{`Preview: ${page.name}`}</title>
      <FontLinks typography={db.typography} />
      <div className="sticky top-0 z-50 flex items-center gap-3 bg-navy px-4 py-2 text-sm text-white">
        <span className="rounded bg-gold px-2 py-0.5 text-xs font-semibold uppercase tracking-wide">Preview</span>
        <span className="truncate">
          {page.name}: draft{page.status === "published" ? " (a published version is live)" : ", not published yet"}
        </span>
      </div>
      <PageRenderer tree={page.draft} typography={db.typography} blocks={db.blocks} />
    </>
  );
}
