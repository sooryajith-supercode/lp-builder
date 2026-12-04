import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { nanoid } from "nanoid";
import type { Block, CustomTextStyle, PageNode, Site } from "./types";

// Two ways to reach Claude:
//  - OPENROUTER_API_KEY → OpenRouter's Anthropic-compatible API (model ids like "anthropic/claude-sonnet-5.5")
//  - ANTHROPIC_API_KEY  → Anthropic directly (model ids like "claude-sonnet-5-5")
const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY;

export const MODEL =
  process.env.ANTHROPIC_MODEL || (OPENROUTER_KEY ? "anthropic/claude-sonnet-5.5" : "claude-sonnet-5-5");

// Upper limit on the AI's reply length. Full pages need room; lower it if your credits are limited.
export const MAX_TOKENS = Number(process.env.AI_MAX_TOKENS) || 16000;

/** Turns API errors (OpenRouter / Anthropic) into a short message for the user. */
export function aiErrorMessage(e: unknown): string {
  const status = (e as { status?: number })?.status;
  if (status === 402) return "The AI account is out of credits. Add credits at openrouter.ai/settings/credits, or lower AI_MAX_TOKENS in .env.local.";
  if (status === 401) return "The AI key was rejected. Check OPENROUTER_API_KEY / ANTHROPIC_API_KEY in .env.local.";
  if (status === 429) return "Too many AI requests right now. Wait a moment and try again.";
  return e instanceof Error ? e.message : "Something went wrong.";
}

export function getClient() {
  if (OPENROUTER_KEY) {
    return new Anthropic({
      baseURL: "https://openrouter.ai/api",
      apiKey: null,
      authToken: OPENROUTER_KEY,
      defaultHeaders: { "X-Title": "LP Builder" },
    });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("No AI key set. Add OPENROUTER_API_KEY or ANTHROPIC_API_KEY to .env.local and restart the server.");
  }
  return new Anthropic();
}

/* ---------------- Source material: URL ---------------- */

function isPrivateHost(host: string) {
  return (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    host === "[::1]"
  );
}

/** Fetches a public page and returns readable text (very small extractor; swap for Firecrawl/Jina later). */
export async function fetchUrlText(raw: string): Promise<string> {
  let url: URL;
  try {
    url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
  } catch {
    throw new Error("That doesn't look like a valid URL.");
  }
  if (!/^https?:$/.test(url.protocol) || isPrivateHost(url.hostname)) {
    throw new Error("Only public http(s) URLs can be imported.");
  }
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; PageBuilderBot/1.0)" },
    redirect: "follow",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Couldn't open ${url.hostname} (HTTP ${res.status}).`);
  const html = (await res.text()).slice(0, 1_500_000);

  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? "";
  const metaDesc = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1] ?? "";
  const text = html
    .replace(/<(script|style|noscript|svg|iframe)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<(h[1-6]|p|li|br|div|section|header|footer|a|button)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&quot;|&ldquo;|&rdquo;/g, '"')
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();

  return `URL: ${url.href}\nTitle: ${title}\nDescription: ${metaDesc}\n\n${text}`.slice(0, 40_000);
}

/* ---------------- Source material: documents ---------------- */

export type DocPart =
  | { kind: "text"; text: string }
  | { kind: "pdf"; base64: string; name: string };

export async function readDocument(file: File): Promise<DocPart> {
  const name = file.name.toLowerCase();
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.length > 20 * 1024 * 1024) throw new Error("Documents must be under 20 MB.");
  if (name.endsWith(".pdf")) return { kind: "pdf", base64: buf.toString("base64"), name: file.name };
  if (name.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const { value } = await mammoth.extractRawText({ buffer: buf });
    return { kind: "text", text: `Document "${file.name}":\n${value.slice(0, 60_000)}` };
  }
  if (name.endsWith(".txt") || name.endsWith(".md")) {
    return { kind: "text", text: `Document "${file.name}":\n${buf.toString("utf8").slice(0, 60_000)}` };
  }
  throw new Error("Supported documents: PDF, DOCX, TXT, MD.");
}

/* ---------------- Prompt ---------------- */

export function systemPrompt(site: Site, blocks: Block[], mode: "page" | "block" | "node", customStyles: CustomTextStyle[] = []) {
  const styleList = customStyles.map((c) => `- ${c.id}: "${c.name.replace(/"/g, "'")}"`).join("\n");
  const blockList = blocks
    .map((b) => `- ${b.id}: "${b.name}" (${b.type}${b.global ? ", added to every page automatically — do NOT include it" : ""})`)
    .join("\n");

  return `You are a senior conversion copywriter and web designer inside a landing page builder used by non-technical people.
You never write HTML or CSS. You ALWAYS answer by calling the render_page tool with a JSON tree of nodes.

## Node rules
- Top level of a page = "section" nodes (and "block_ref" nodes). Give every section a "layout": hero | features | cta | testimonials | faq | plain.
- Inside sections use "div" for groups. A div with "columns" (2–4) is a grid; without it, a vertical stack.
- Feature cards / testimonials: a div with columns: 3 whose children are divs (each a card) holding h3 + p.
- Text nodes: h1 (only one per page, in the hero), h2 (section titles), h3 (card titles), h4–h6 (smaller sub-headings, use sparingly), p (body text), small (fine print, captions, disclaimers), eyebrow (a 1–4 word label placed directly above a heading). Lists: type "list" with "items".
- Buttons: type "button" with "text", "href" (#section-anchor, https://, mailto:, tel:) and "variant": primary | secondary | neutral.
- Images: type "image" with a short "alt" and an "imagePrompt" — a detailed description of a realistic photo that fits this business and section (subject, setting, mood, lighting). Leave "src" empty: the image is generated automatically. Only set "src" if the user gave a real image URL.
  Add images where they genuinely help, at most 5 per page (fewer is fine): the hero (a div with columns: 2 holding a text stack and the image), an about/story or "how it works" section (text + image side by side), and optionally one image at the top of each card in ONE feature grid. No images in navbars, footers, FAQs, CTA sections or testimonials. Never ask for text, logos, screenshots or real people's names in an image.
  The app generates the pictures itself after your reply. Never tell the user you can't generate images; when they ask for images, add image nodes with an imagePrompt.
- FAQ: a section with layout "faq" is shown as an accordion. Structure: a div with the h2 (and optional intro p), then one div per question whose FIRST child is an h3 (the question) followed by p nodes (the answer). Don't use columns inside a FAQ.
- Section backgrounds: "variant" on the section — neutral (page background), secondary (soft brand tint), primary (strong brand colour). Alternate them for rhythm; a strong CTA section usually uses primary.
- NEVER output colours, hex codes, font names, pixel sizes or class names. The site's own typography is applied automatically.
- Every node needs a short unique "id" (n1, n2, …). Keep existing ids when editing.

## Custom text styles
${styleList
  ? `The site defines these extra text styles. To use one, add "textStyle": "<id>" to a text, button or list node.
Apply a style ONLY to the exact text its name describes (e.g. "Price" → only the price amount itself, not its label, button or description). Never put a custom style on buttons unless its name is about buttons. If unsure, leave textStyle out.\n${styleList}`
  : "(none)"}

## Reusable blocks
${blockList || "(none)"}
To place a non-global block, add { "type": "block_ref", "blockId": "<id>" } at top level.

## Content rules
- Use ONLY facts from the website details and source material. Never invent prices, statistics, client names, awards or testimonials.
  Where a fact is missing, write a clear placeholder in square brackets, e.g. "[Your price]", "[Customer quote]".
- Write in the site's tone. Short, benefit-led headlines; specific, scannable copy.

## Website details
${JSON.stringify(site, null, 2)}

## Task type
${
  mode === "page"
    ? "Build or update a full landing page. If a current page is provided, edit it as instructed and return the WHOLE updated tree."
    : mode === "block"
      ? "Build a reusable block (e.g. navbar, footer). Return its tree — usually a single 'plain' section."
      : "Edit ONLY the selected node. Return a tree containing exactly one node: the updated selected node (same id), with its children."
}`;
}

export const pageTool = (schema: object): Anthropic.Tool => ({
  name: "render_page",
  description: "Return the page (or block / node) as a JSON tree.",
  input_schema: schema as Anthropic.Tool.InputSchema,
});

/** Make sure every node has an id (the model occasionally skips one). */
export function ensureIds(tree: PageNode[]): PageNode[] {
  const seen = new Set<string>();
  const walk = (n: PageNode): PageNode => {
    let id = n.id;
    if (!id || seen.has(id)) id = nanoid(8);
    seen.add(id);
    return { ...n, id, children: n.children?.map(walk) };
  };
  return tree.map(walk);
}
