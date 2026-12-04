import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { now, readDB, updateDB } from "@/lib/db";
import { slugify } from "@/lib/tree";
import type { Page } from "@/lib/types";

export async function GET() {
  return NextResponse.json((await readDB()).pages);
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Partial<Page>;
  const name = body.name?.trim() || "Untitled page";
  const db = await readDB();
  let slug = slugify(name);
  while (db.pages.some((p) => p.slug === slug)) slug = `${slugify(name)}-${nanoid(4).toLowerCase()}`;

  const page: Page = {
    id: "pg_" + nanoid(10),
    name,
    slug,
    type: body.type ?? "landing",
    status: "draft",
    live: false,
    draft: body.draft ?? [],
    published: null,
    previewToken: nanoid(24),
    visits: 0,
    createdAt: now(),
    updatedAt: now(),
  };
  await updateDB((d) => {
    d.pages.unshift(page);
  });
  return NextResponse.json(page, { status: 201 });
}
