import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { nanoid } from "nanoid";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Block, DB, Page } from "./types";
import { DEFAULT_TEXT_STYLES } from "./typography";

// Storage for the whole app. Every page and API route goes through readDB / updateDB.
//  - SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY set → Supabase (tables in supabase/schema.sql)
//  - otherwise → local JSON file data/db.json (zero setup)
const DB_PATH = path.join(process.cwd(), "data", "db.json");

const now = () => new Date().toISOString();

function seed(): DB {
  return {
    site: {
      name: "",
      companyName: "",
      logoUrl: "",
      website: "",
      description: "",
      services: "",
      audience: "",
      tone: "Professional and friendly",
      contactEmail: "",
      phone: "",
      address: "",
      socials: "",
    },
    typography: {
      headingFont: "Inter",
      bodyFont: "Inter",
      colors: { primary: "#002349", secondary: "#957C3D", background: "#FFFFFF", text: "#1A1A1A" },
      radius: 8,
      styles: structuredClone(DEFAULT_TEXT_STYLES),
    },
    blocks: [
      {
        id: "blk_navbar",
        name: "Navbar",
        type: "navbar",
        global: true,
        position: "top",
        updatedAt: now(),
        tree: [
          {
            id: nanoid(8),
            type: "section",
            layout: "plain",
            variant: "neutral",
            children: [
              {
                id: nanoid(8),
                type: "div",
                columns: 2,
                children: [
                  { id: nanoid(8), type: "h3", text: "[Company name]" },
                  { id: nanoid(8), type: "button", text: "Contact us", href: "#contact", variant: "primary" },
                ],
              },
            ],
          },
        ],
      },
      {
        id: "blk_footer",
        name: "Footer",
        type: "footer",
        global: true,
        position: "bottom",
        updatedAt: now(),
        tree: [
          {
            id: nanoid(8),
            type: "section",
            layout: "plain",
            variant: "primary",
            children: [
              { id: nanoid(8), type: "p", text: "© [Year] [Company name]. All rights reserved." },
            ],
          },
        ],
      },
      {
        id: "blk_footnote",
        name: "Footnote",
        type: "footnote",
        global: false,
        position: "bottom",
        updatedAt: now(),
        tree: [
          {
            id: nanoid(8),
            type: "section",
            layout: "plain",
            variant: "neutral",
            children: [{ id: nanoid(8), type: "p", text: "[Disclaimer or footnote text]" }],
          },
        ],
      },
    ],
    pages: [],
  };
}

// Serialise all writes within this server process so concurrent requests can't clobber each other.
let queue: Promise<unknown> = Promise.resolve();
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

/* ---------------- Backend: Supabase ---------------- */

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const usingSupabase = Boolean(SUPABASE_URL && SUPABASE_KEY);

let client: SupabaseClient | null = null;
/** Supabase client (server only). Also used for Storage in lib/images.ts. */
export function supabase(): SupabaseClient {
  return sb();
}

function sb(): SupabaseClient {
  client ??= createClient(SUPABASE_URL!, SUPABASE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

function check<T>(res: { data: T; error: { message: string } | null }, what: string): T {
  if (res.error) {
    const msg = res.error.message;
    if (/<!DOCTYPE html|<html/i.test(msg)) {
      throw new Error(
        "Supabase returned a web page instead of data: SUPABASE_URL is wrong. Use the Project URL, like https://<project-ref>.supabase.co (not the dashboard link)."
      );
    }
    const hint = /relation .* does not exist|Could not find the table/i.test(msg)
      ? " Run supabase/schema.sql in the Supabase SQL Editor first."
      : /permission denied/i.test(msg)
        ? " Run the GRANT lines at the end of supabase/schema.sql in the Supabase SQL Editor."
        : "";
    throw new Error(`Supabase ${what} failed: ${msg}.${hint}`);
  }
  return res.data;
}

type BlockRow = {
  id: string; name: string; type: Block["type"]; global: boolean;
  position: Block["position"]; tree: Block["tree"]; updated_at: string;
};
type PageRow = {
  id: string; name: string; slug: string; type: Page["type"]; status: Page["status"]; live: boolean;
  draft: Page["draft"]; published: Page["published"]; preview_token: string; visits: number;
  created_at: string; updated_at: string;
};

const blockToRow = (b: Block): BlockRow => ({
  id: b.id, name: b.name, type: b.type, global: b.global, position: b.position, tree: b.tree, updated_at: b.updatedAt,
});
const rowToBlock = (r: BlockRow): Block => ({
  id: r.id, name: r.name, type: r.type, global: r.global, position: r.position, tree: r.tree, updatedAt: r.updated_at,
});
const pageToRow = (p: Page): PageRow => ({
  id: p.id, name: p.name, slug: p.slug, type: p.type, status: p.status, live: p.live, draft: p.draft,
  published: p.published, preview_token: p.previewToken, visits: p.visits, created_at: p.createdAt, updated_at: p.updatedAt,
});
const rowToPage = (r: PageRow): Page => ({
  id: r.id, name: r.name, slug: r.slug, type: r.type, status: r.status, live: r.live, draft: r.draft,
  published: r.published, previewToken: r.preview_token, visits: r.visits, createdAt: r.created_at, updatedAt: r.updated_at,
});

async function sbRead(): Promise<DB> {
  const [settings, blocks, pages] = await Promise.all([
    sb().from("settings").select("site, typography").eq("id", 1).maybeSingle(),
    sb().from("blocks").select("id, name, type, global, position, tree, updated_at").order("seq"),
    sb().from("pages")
      .select("id, name, slug, type, status, live, draft, published, preview_token, visits, created_at, updated_at")
      .order("seq", { ascending: false }),
  ]);
  const s = check(settings, "read settings");
  if (!s) return sbSeed();
  return {
    site: s.site,
    typography: s.typography,
    blocks: (check(blocks, "read blocks") as BlockRow[]).map(rowToBlock),
    pages: (check(pages, "read pages") as PageRow[]).map(rowToPage),
  };
}

// First run on an empty project: insert the default settings and blocks.
async function sbSeed(): Promise<DB> {
  const db = seed();
  check(await sb().from("blocks").upsert(db.blocks.map(blockToRow), { ignoreDuplicates: true }), "seed blocks");
  check(
    await sb().from("settings").upsert({ id: 1, site: db.site, typography: db.typography }, { ignoreDuplicates: true }),
    "seed settings"
  );
  return sbRead();
}

// Writes only what changed between `before` and `after`.
async function sbWrite(before: DB, after: DB): Promise<void> {
  if (JSON.stringify([before.site, before.typography]) !== JSON.stringify([after.site, after.typography])) {
    check(await sb().from("settings").upsert({ id: 1, site: after.site, typography: after.typography }), "save settings");
  }
  await syncTable("blocks", before.blocks, after.blocks, blockToRow);
  // Pages are listed newest first; insert new ones oldest-first so their order is kept.
  await syncTable("pages", [...before.pages].reverse(), [...after.pages].reverse(), pageToRow);
}

async function syncTable<T extends { id: string }>(
  table: string,
  before: T[],
  after: T[],
  toRow: (x: T) => Record<string, unknown>
): Promise<void> {
  const old = new Map(before.map((x) => [x.id, JSON.stringify(x)]));
  const ids = new Set(after.map((x) => x.id));
  const removed = before.filter((x) => !ids.has(x.id)).map((x) => x.id);
  const changed = after.filter((x) => old.get(x.id) !== JSON.stringify(x));
  // Delete first so a freed-up slug can be reused in the same update.
  if (removed.length) check(await sb().from(table).delete().in("id", removed), `delete ${table}`);
  if (changed.length) check(await sb().from(table).upsert(changed.map(toRow)), `save ${table}`);
}

/* ---------------- Backend: JSON file ---------------- */

async function readRaw(): Promise<DB | null> {
  try {
    return JSON.parse(await fs.readFile(DB_PATH, "utf8")) as DB;
  } catch {
    return null;
  }
}

async function writeRaw(db: DB): Promise<void> {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  const tmp = `${DB_PATH}.${process.pid}.${nanoid(6)}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmp, DB_PATH);
}

async function fileRead(): Promise<DB> {
  const db = await readRaw();
  if (db) return db;
  return locked(async () => {
    const again = await readRaw();
    if (again) return again;
    const fresh = seed();
    await writeRaw(fresh);
    return fresh;
  });
}

/* ---------------- Public API ---------------- */

export async function readDB(): Promise<DB> {
  return usingSupabase ? sbRead() : fileRead();
}

export async function updateDB(fn: (db: DB) => void | Promise<void>): Promise<DB> {
  return locked(async () => {
    if (usingSupabase) {
      const before = await sbRead();
      const after = structuredClone(before);
      await fn(after);
      await sbWrite(before, after);
      return after;
    }
    const db = (await readRaw()) ?? seed();
    await fn(db);
    await writeRaw(db);
    return db;
  });
}

export { now };
