import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { nanoid } from "nanoid";
import { supabase, usingSupabase } from "./db";

// AI image generation for page images.
// The page AI writes an `imagePrompt` on each image node; the editor then calls /api/ai/image for each one.
//  - Generator: Pollinations. Free without a key (1 image / 45 s per IP); POLLINATIONS_API_KEY removes the wait. Set IMAGE_GENERATION=off in .env.local to turn it off.
//  - Storage: Supabase Storage bucket "page-images" when Supabase is configured, else data/images (served at /img/<file>).

export const imagesEnabled = (process.env.IMAGE_GENERATION ?? "on").toLowerCase() !== "off";

const BUCKET = "page-images";
const LOCAL_DIR = path.join(process.cwd(), "data", "images");
const STYLE = "professional photograph, natural light, high detail, no text, no words, no logos, no watermark";

export type ImageShape = "wide" | "card";
const SIZES: Record<ImageShape, { width: number; height: number }> = {
  wide: { width: 1280, height: 800 },
  card: { width: 800, height: 600 },
};

export class RateLimitError extends Error {
  constructor(public retryAfter: number) {
    super(`The free image service allows one image every 45 seconds. Wait ${retryAfter}s, or add POLLINATIONS_API_KEY to .env.local.`);
  }
}

// Without a key the free service allows 1 image per ~45 s per IP. Requests are queued and spaced out
// here, so two tabs or quick clicks never collide (a rejected request may also restart the 45 s).
const GAP_MS = 47_000;
let queue: Promise<unknown> = Promise.resolve();
let lastCall = 0;

/** Generates one image and returns the URL to put in `src`. */
export function generateImage(prompt: string, shape: ImageShape = "wide"): Promise<string> {
  const run = queue.then(async () => {
    if (!process.env.POLLINATIONS_API_KEY) {
      const wait = lastCall + GAP_MS - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    }
    try {
      return await generateNow(prompt, shape);
    } finally {
      lastCall = Date.now();
    }
  });
  queue = run.catch(() => undefined);
  return run;
}

async function generateNow(prompt: string, shape: ImageShape): Promise<string> {
  const clean = prompt.replace(/\s+/g, " ").trim().slice(0, 400);
  if (!clean) throw new Error("Describe the image first.");
  const { width, height } = SIZES[shape];
  const seed = Math.floor(Math.random() * 1_000_000);
  const url =
    `https://image.pollinations.ai/prompt/${encodeURIComponent(`${clean}. ${STYLE}`)}` +
    `?width=${width}&height=${height}&nologo=true&seed=${seed}`;

  const headers: Record<string, string> = {};
  if (process.env.POLLINATIONS_API_KEY) headers.Authorization = `Bearer ${process.env.POLLINATIONS_API_KEY}`;

  let res = await fetch(url, { headers, signal: AbortSignal.timeout(90_000) });
  if (res.status >= 500) res = await fetch(url, { headers, signal: AbortSignal.timeout(90_000) }); // one retry
  if (res.status === 402 || res.status === 429) {
    // Free tier without a key: 1 image every ~45 s per IP. Tell the caller how long to wait.
    const text = await res.text().catch(() => "");
    const secs = Number(/retry after (\d+)\s*s/i.exec(text)?.[1]) || 45;
    throw new RateLimitError(secs);
  }
  if (!res.ok) throw new Error(`The image service answered ${res.status}. Try again in a minute.`);
  const type = res.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) throw new Error("The image service didn't return an image. Try again.");
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 1000 || buf.length > 10 * 1024 * 1024) throw new Error("The image service returned a broken image.");

  const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
  return save(buf, `${nanoid(12)}.${ext}`, type);
}

async function save(buf: Buffer, file: string, type: string): Promise<string> {
  if (usingSupabase) {
    const storage = supabase().storage;
    let up = await storage.from(BUCKET).upload(file, buf, { contentType: type, cacheControl: "31536000" });
    if (up.error && /not found/i.test(up.error.message)) {
      // First image ever: create the public bucket, then retry.
      const made = await storage.createBucket(BUCKET, { public: true });
      if (made.error && !/exists/i.test(made.error.message)) throw new Error(`Supabase Storage: ${made.error.message}`);
      up = await storage.from(BUCKET).upload(file, buf, { contentType: type, cacheControl: "31536000" });
    }
    if (up.error) throw new Error(`Supabase Storage: ${up.error.message}`);
    return storage.from(BUCKET).getPublicUrl(file).data.publicUrl;
  }
  await fs.mkdir(LOCAL_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_DIR, file), buf);
  return `/img/${file}`;
}

/** Reads a locally stored image (for /img/<file>). Returns null if the name is invalid or missing. */
export async function readLocalImage(file: string): Promise<{ buf: Buffer; type: string } | null> {
  if (!/^[A-Za-z0-9_-]{6,40}\.(jpg|png|webp)$/.test(file)) return null;
  try {
    const buf = await fs.readFile(path.join(LOCAL_DIR, file));
    const type = file.endsWith(".png") ? "image/png" : file.endsWith(".webp") ? "image/webp" : "image/jpeg";
    return { buf, type };
  } catch {
    return null;
  }
}
