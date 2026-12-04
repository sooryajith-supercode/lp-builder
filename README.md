# AI Landing Page Builder

A dashboard where non-technical users build landing pages by typing, pasting a URL or uploading a document.
Brand colours: navy `#002349`, gold `#957C3D`.

## Run it

```bash
npm install
cp .env.example .env.local      # then add your ANTHROPIC_API_KEY
npm run dev                     # http://localhost:3000
```

By default all data is saved in `data/db.json`, which is created automatically on first run. No database setup needed to start.

### Use Supabase instead

1. Create a project at https://supabase.com.
2. SQL Editor → New query → paste `supabase/schema.sql` → **Run**.
3. Project Settings → API: copy the **Project URL** and the **service_role** (secret) key into `.env.local` as `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
4. Restart `npm run dev`. On first load the default settings and blocks are created in Supabase.

The service role key is only used on the server (`lib/db.ts` imports `server-only`). Never expose it with a `NEXT_PUBLIC_` prefix.

## Screens

| Sidebar | What it does |
|---|---|
| Overview | Counts and a 4-step getting-started checklist |
| Website details | Business info, audience, tone, contact. **Import** fills it from a URL or PDF/DOCX with AI |
| Pages | Table: Live toggle, name, status, type, actions (Edit, Preview ↗, Duplicate, Delete), last edited, visits |
| Blocks | Navbar, Footer, Footnote seeded. "Every page" toggle adds a block to all pages automatically |
| Typography | Heading/body fonts (Google Fonts), 4 colours, corner radius, with a live preview. The AI can only use these |

**Editor** (`/editor/<id>`, for both pages and blocks)
- Left: element tree (section → div → h1 / p / button). Click to select; move up/down; remove.
- Middle: the page itself. Click any element to select it. Switch between desktop and mobile width.
- Right: properties of the selected element, plus the AI chat (text + URL + document). With an element selected, "Only change the selected element" edits just that part.
- Top: Undo, Save draft, **Preview ↗**, Publish / Update.

## Preview and publishing (WordPress-style)

- Each page stores a `draft` and a `published` copy. **Save draft** changes only the draft.
- **Preview ↗** saves, then opens `/preview/<pageId>?token=<previewToken>` in a new tab. It shows the saved draft with a "Preview" bar and `noindex`. Use **Copy preview link** to share it with a client.
- **Publish** copies the draft to the published copy. The live page is at `/p/<slug>`.
- The **Live** toggle in the Pages table takes a published page offline (404) without deleting it.

## How the AI works

`POST /api/ai/generate` (multipart): `prompt`, `mode` (`page` | `block` | `node`), `tree`, `selectedId`, `url`, `file`

1. URL → fetched and turned into plain text (`lib/ai.ts › fetchUrlText`). PDF → sent to Claude directly. DOCX → text via `mammoth`.
2. The system prompt includes the website details, the list of blocks, and strict rules: JSON only, no colours or fonts, no invented facts (use `[placeholders]`).
3. Claude must answer by calling the `render_page` tool, so the response is always structured JSON.
4. The result is validated with Zod (`lib/schema.ts`) before it reaches the editor.

**Images:** the AI marks where a photo fits (hero, about, one feature grid) and writes an `imagePrompt` for each. The editor then calls `POST /api/ai/image` for each image, one by one (`lib/images.ts`: Pollinations, free; `POLLINATIONS_API_KEY` removes the 45-second wait). Files go to the Supabase Storage bucket `page-images` (created automatically), or to `data/images` served at `/img/<file>`. Select an image to change its description and click **Generate image**.

Typography is never part of the AI's output. `components/renderer/PageRenderer.tsx` applies it through CSS variables (`--lp-primary`, `--lp-font-heading`, …), so every page matches the main site.

## Project map

```
app/(dashboard)/         Overview, website, pages, blocks, typography (sidebar layout)
app/editor/[id]/         Page & block editor
app/preview/[id]/        Draft preview (new tab, token-protected)
app/p/[slug]/            Published page
app/api/                 site, typography, blocks, pages (+ publish), ai/generate, ai/import-site
components/dashboard/    Sidebar, Topbar (Create menu), Tabs, Switch, tables, forms
components/editor/       Editor, TreePanel, PropsPanel, ChatPanel
components/renderer/     PageRenderer (JSON → HTML, theme via CSS variables)
lib/                     types, db (JSON file store), schema (Zod + tool schema), ai, tree helpers
```

## Next steps for production

1. **Database + auth:** replace `lib/db.ts` with Supabase (Postgres + Auth). The functions `readDB`/`updateDB` are the only things to swap. Add `user_id`/`site_id` so each customer sees only their own data.
2. **Multiple sites per account:** add a site switcher in the sidebar footer.
3. **Better URL import:** swap `fetchUrlText` for Firecrawl or Jina Reader (they handle JavaScript-heavy sites).
4. **Streaming:** stream the AI response so the page fills in while it generates.
5. **Media library:** uploads to Supabase Storage / S3 (sidebar item is already there as "Soon").
6. **Forms & leads:** add a `form` node type and a submissions table.
7. **Custom domains / hosting:** serve `/p/<slug>` on `customer.yourapp.com`, or export static HTML to Vercel or Cloudflare Pages.
8. **Rate limits:** cap AI calls per user per day to control cost.
