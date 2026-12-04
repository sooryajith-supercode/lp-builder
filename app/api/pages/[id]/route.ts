import { NextResponse } from "next/server";
import { now, readDB, updateDB } from "@/lib/db";
import { slugify } from "@/lib/tree";
import { TreeSchema } from "@/lib/schema";
import type { Page } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const page = (await readDB()).pages.find((p) => p.id === id);
  return page ? NextResponse.json(page) : NextResponse.json({ error: "Not found" }, { status: 404 });
}

// Save draft / rename / toggle live. Never touches the published copy.
export async function PUT(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = (await req.json()) as Partial<Page>;
  if (body.draft) {
    const parsed = TreeSchema.safeParse(body.draft);
    if (!parsed.success) return NextResponse.json({ error: "Invalid page tree" }, { status: 400 });
  }
  let out: Page | undefined;
  let conflict = false;
  await updateDB((d) => {
    const p = d.pages.find((x) => x.id === id);
    if (!p) return;
    if (body.slug !== undefined) {
      const s = slugify(body.slug);
      if (d.pages.some((x) => x.id !== id && x.slug === s)) {
        conflict = true;
        return;
      }
      p.slug = s;
    }
    if (body.name !== undefined) p.name = body.name;
    if (body.type !== undefined) p.type = body.type;
    if (body.draft !== undefined) p.draft = body.draft;
    if (body.live !== undefined) p.live = body.live && p.published !== null;
    p.updatedAt = now();
    out = p;
  });
  if (conflict) return NextResponse.json({ error: "That URL is already used by another page" }, { status: 409 });
  return out ? NextResponse.json(out) : NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  await updateDB((d) => {
    d.pages = d.pages.filter((p) => p.id !== id);
  });
  return NextResponse.json({ ok: true });
}
