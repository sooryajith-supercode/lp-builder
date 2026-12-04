import { NextResponse } from "next/server";
import { now, updateDB } from "@/lib/db";
import type { Page } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

// Copies the draft into the published version (like WordPress "Publish").
export async function POST(_req: Request, { params }: Ctx) {
  const { id } = await params;
  let out: Page | undefined;
  await updateDB((d) => {
    const p = d.pages.find((x) => x.id === id);
    if (!p) return;
    p.published = structuredClone(p.draft);
    p.status = "published";
    p.live = true;
    p.updatedAt = now();
    out = p;
  });
  return out ? NextResponse.json(out) : NextResponse.json({ error: "Not found" }, { status: 404 });
}

// Unpublish
export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  let out: Page | undefined;
  await updateDB((d) => {
    const p = d.pages.find((x) => x.id === id);
    if (!p) return;
    p.published = null;
    p.status = "draft";
    p.live = false;
    p.updatedAt = now();
    out = p;
  });
  return out ? NextResponse.json(out) : NextResponse.json({ error: "Not found" }, { status: 404 });
}
