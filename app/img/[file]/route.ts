import { readLocalImage } from "@/lib/images";

export const runtime = "nodejs";

// Serves generated images stored in data/images (only used without Supabase).
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const img = await readLocalImage(file);
  if (!img) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(img.buf), {
    headers: { "Content-Type": img.type, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
