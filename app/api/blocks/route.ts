import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { now, readDB, updateDB } from "@/lib/db";
import type { Block } from "@/lib/types";

export async function GET() {
  return NextResponse.json((await readDB()).blocks);
}

export async function POST(req: Request) {
  const body = (await req.json()) as Partial<Block>;
  const block: Block = {
    id: "blk_" + nanoid(8),
    name: body.name?.trim() || "New block",
    type: body.type ?? "custom",
    global: body.global ?? false,
    position: body.position ?? "bottom",
    tree: body.tree ?? [],
    updatedAt: now(),
  };
  await updateDB((d) => {
    d.blocks.push(block);
  });
  return NextResponse.json(block, { status: 201 });
}
