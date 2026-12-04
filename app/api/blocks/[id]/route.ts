import { NextResponse } from "next/server";
import { now, updateDB } from "@/lib/db";
import type { Block } from "@/lib/types";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = (await req.json()) as Partial<Block>;
  let out: Block | undefined;
  await updateDB((d) => {
    const b = d.blocks.find((x) => x.id === id);
    if (!b) return;
    Object.assign(b, body, { id, updatedAt: now() });
    out = b;
  });
  return out ? NextResponse.json(out) : NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  await updateDB((d) => {
    d.blocks = d.blocks.filter((b) => b.id !== id);
  });
  return NextResponse.json({ ok: true });
}
