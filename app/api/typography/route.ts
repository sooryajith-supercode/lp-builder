import { NextResponse } from "next/server";
import { readDB, updateDB } from "@/lib/db";
import type { Typography } from "@/lib/types";
import { validateTypography } from "@/lib/typography";

export async function GET() {
  return NextResponse.json((await readDB()).typography);
}

export async function PUT(req: Request) {
  const body = (await req.json()) as Partial<Typography>;
  const error = validateTypography(body);
  if (error) return NextResponse.json({ error }, { status: 400 });
  const db = await updateDB((d) => {
    d.typography = { ...d.typography, ...body, colors: { ...d.typography.colors, ...body.colors } };
  });
  return NextResponse.json(db.typography);
}
