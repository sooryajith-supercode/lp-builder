import { NextResponse } from "next/server";
import { readDB, updateDB } from "@/lib/db";
import type { Site } from "@/lib/types";

export async function GET() {
  return NextResponse.json((await readDB()).site);
}

export async function PUT(req: Request) {
  const body = (await req.json()) as Partial<Site>;
  const db = await updateDB((d) => {
    d.site = { ...d.site, ...body };
  });
  return NextResponse.json(db.site);
}
