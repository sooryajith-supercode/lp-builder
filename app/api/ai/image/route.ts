import { NextResponse } from "next/server";
import { RateLimitError, generateImage, imagesEnabled } from "@/lib/images";

export const runtime = "nodejs";
export const maxDuration = 300; // may wait in the free-tier queue

// POST { prompt, shape?: "wide" | "card" } → { src }   (429 { error, retryAfter } when the free limit is hit)
export async function POST(req: Request) {
  if (!imagesEnabled) return NextResponse.json({ error: "Image generation is turned off (IMAGE_GENERATION=off)." }, { status: 400 });
  try {
    const body = await req.json().catch(() => ({}));
    const prompt = typeof body.prompt === "string" ? body.prompt.slice(0, 600) : "";
    const shape = body.shape === "card" ? "card" : "wide";
    if (!prompt.trim()) return NextResponse.json({ error: "Describe the image first." }, { status: 400 });
    return NextResponse.json({ src: await generateImage(prompt, shape) });
  } catch (e) {
    if (e instanceof RateLimitError) return NextResponse.json({ error: e.message, retryAfter: e.retryAfter }, { status: 429 });
    return NextResponse.json({ error: e instanceof Error ? e.message : "Image generation failed." }, { status: 502 });
  }
}
