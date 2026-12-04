"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Copy, ExternalLink, Loader2, Monitor, Smartphone, Undo2 } from "lucide-react";
import type { Block, Page, PageNode, Typography } from "@/lib/types";
import { FontLinks, PageRenderer } from "@/components/renderer/PageRenderer";
import { findNode, removeNode, replaceNode, updateNode } from "@/lib/tree";
import { TreePanel } from "./TreePanel";
import { PropsPanel } from "./PropsPanel";
import { ChatPanel, type ChatMsg } from "./ChatPanel";

interface Doc {
  id: string;
  name: string;
  tree: PageNode[];
  page?: Page;
  block?: Block;
}

export function Editor({
  kind,
  doc,
  typography,
  blocks,
  source,
}: {
  kind: "page" | "block";
  doc: Doc;
  typography: Typography;
  blocks: Block[];
  source?: "url" | "doc";
}) {
  const [name, setName] = useState(doc.name);
  const [tree, setTree] = useState<PageNode[]>(doc.tree);
  const [history, setHistory] = useState<PageNode[][]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [page, setPage] = useState<Page | undefined>(doc.page);
  const [block, setBlock] = useState<Block | undefined>(doc.block);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [busy, setBusy] = useState(false);
  const [imageStatus, setImageStatus] = useState("");
  const imageRun = useRef(0); // 1 = running, 0 = idle, -1 = unmounted
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [copied, setCopied] = useState(false);

  const selected = useMemo(() => (selectedId ? findNode(tree, selectedId) : null), [tree, selectedId]);

  // Warn before leaving with unsaved changes
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const commit = useCallback(
    (next: PageNode[]) => {
      setHistory((h) => [...h.slice(-30), tree]);
      setTree(next);
      setDirty(true);
    },
    [tree]
  );

  useEffect(() => () => void (imageRun.current = -1), []); // stop on unmount
  const treeRef = useRef(tree);
  treeRef.current = tree;
  const pendingCount = useMemo(() => pendingImages(tree).length, [tree]);

  /**
   * Generates pictures for image nodes that have a description but no src, one at a time.
   * Only one run at a time; a run started while another is going just lets the current one continue
   * (it re-reads the tree, so images added by a later AI reply are picked up too).
   */
  async function fillImages(limit = 6) {
    if (imageRun.current > 0) return;
    imageRun.current = 1;
    let made = 0;
    const failed = new Map<string, string>();
    try {
      while (made + failed.size < limit) {
        const todo = pendingImages(treeRef.current).filter((j) => !failed.has(j.id));
        if (!todo.length) break;
        const job = todo[0];
        const total = Math.min(limit, made + failed.size + todo.length);
        const label = `Making image ${made + failed.size + 1} of ${total}`;
        let done = false;
        for (let attempt = 0; attempt < 4 && !done; attempt++) {
          setImageStatus(`${label}… (free service: about 45 s per image)`);
          const res = await fetch("/api/ai/image", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt: job.prompt, shape: job.shape }),
          }).catch(() => null);
          const data = res ? await res.json().catch(() => ({})) : {};
          if (imageRun.current < 0) return;
          if (res?.ok && data.src) {
            // Functional update: keeps edits made while the image was being generated.
            setTree((t) => (findNode(t, job.id) && !findNode(t, job.id)!.src ? updateNode(t, job.id, { src: data.src }) : t));
            setDirty(true);
            made++;
            done = true;
          } else if (res?.status === 429 && attempt < 3) {
            for (let sec = Math.min(Number(data.retryAfter) || 45, 90) + 2; sec > 0; sec--) {
              if (imageRun.current < 0) return;
              setImageStatus(`${label}. Free limit, trying again in ${sec}s…`);
              await new Promise((r) => setTimeout(r, 1000));
            }
          } else {
            failed.set(job.id, data.error || "Image generation failed.");
            done = true;
          }
        }
      }
    } finally {
      if (imageRun.current > 0) imageRun.current = 0;
      setImageStatus("");
    }
    const left = pendingImages(treeRef.current).length;
    const parts: string[] = [];
    if (made) parts.push(`${made} image${made > 1 ? "s" : ""} ready. Press Save draft to keep ${made > 1 ? "them" : "it"}.`);
    if (failed.size) parts.push(`${failed.size} image${failed.size > 1 ? "s" : ""} failed (${[...failed.values()][0]})`);
    if (left) parts.push(`${left} image${left > 1 ? "s" : ""} still empty: click "Generate missing images" to make ${left > 1 ? "them" : "it"}.`);
    if (parts.length) setMessages((m) => [...m, { role: failed.size && !made ? "error" : "ai", text: parts.join(" ") }]);
  }

  function undo() {
    setHistory((h) => {
      if (!h.length) return h;
      setTree(h[h.length - 1]);
      setDirty(true);
      return h.slice(0, -1);
    });
  }

  async function save(): Promise<boolean> {
    setSaving(true);
    const res =
      kind === "page"
        ? await fetch(`/api/pages/${doc.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, draft: tree, slug: page?.slug }),
          })
        : await fetch(`/api/blocks/${doc.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, tree, global: block?.global, position: block?.position, type: block?.type }),
          });
    setSaving(false);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setMessages((m) => [...m, { role: "error", text: err.error ?? "Couldn't save." }]);
      return false;
    }
    const data = await res.json();
    if (kind === "page") setPage(data);
    else setBlock(data);
    setDirty(false);
    return true;
  }

  // WordPress-style preview: save the draft, then open the preview URL in a new tab.
  async function preview() {
    if (!page) return;
    const tab = window.open("about:blank", "_blank"); // open synchronously so popup blockers allow it
    if (dirty) await save();
    const href = `/preview/${page.id}?token=${page.previewToken}`;
    if (tab) tab.location.href = href;
    else window.location.href = href;
  }

  async function publish() {
    if (!page) return;
    setPublishing(true);
    if (dirty && !(await save())) {
      setPublishing(false);
      return;
    }
    const res = await fetch(`/api/pages/${page.id}/publish`, { method: "POST" });
    setPage(await res.json());
    setPublishing(false);
    setMessages((m) => [...m, { role: "ai", text: `Published. Live at /p/${page.slug}` }]);
  }

  async function copyPreviewLink() {
    if (!page) return;
    await navigator.clipboard.writeText(`${window.location.origin}/preview/${page.id}?token=${page.previewToken}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function send({ prompt, url, file, onlySelected }: { prompt: string; url: string; file: File | null; onlySelected: boolean }) {
    const label = [prompt, url && `URL: ${url}`, file && `File: ${file.name}`].filter(Boolean).join("\n");
    setMessages((m) => [...m, { role: "user", text: label }]);
    setBusy(true);

    const mode = onlySelected && selectedId ? "node" : kind === "block" ? "block" : "page";
    const fd = new FormData();
    fd.append("prompt", prompt);
    fd.append("mode", mode);
    fd.append("tree", JSON.stringify(tree));
    if (selectedId) fd.append("selectedId", selectedId);
    if (url) fd.append("url", url);
    if (file) fd.append("file", file);

    try {
      const res = await fetch("/api/ai/generate", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      let next: PageNode[] = tree;
      if (mode === "node" && selectedId) {
        const node = data.tree[0] as PageNode | undefined;
        if (node) next = replaceNode(tree, selectedId, { ...node, id: selectedId });
      } else {
        next = data.tree;
        setSelectedId(null);
      }
      commit(next);
      setMessages((m) => [...m, { role: "ai", text: `${data.summary} Not saved yet: press Save draft.` }]);
      treeRef.current = next;
      void fillImages();
    } catch (e) {
      setMessages((m) => [...m, { role: "error", text: e instanceof Error ? e.message : "Something went wrong." }]);
    } finally {
      setBusy(false);
    }
  }

  function move(id: string, dir: -1 | 1) {
    const moveIn = (nodes: PageNode[]): PageNode[] => {
      const i = nodes.findIndex((n) => n.id === id);
      if (i >= 0) {
        const j = i + dir;
        if (j < 0 || j >= nodes.length) return nodes;
        const copy = [...nodes];
        [copy[i], copy[j]] = [copy[j], copy[i]];
        return copy;
      }
      return nodes.map((n) => (n.children ? { ...n, children: moveIn(n.children) } : n));
    };
    commit(moveIn(tree));
  }

  const backHref = kind === "page" ? "/pages" : "/blocks";

  return (
    <div className="flex h-screen flex-col">
      <FontLinks typography={typography} />

      {/* Top bar */}
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4">
        <Link href={backHref} className="icon-btn" aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <label htmlFor="doc-name" className="sr-only">Name</label>
        <input
          id="doc-name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setDirty(true);
          }}
          className="h-10 min-w-0 max-w-xs flex-1 rounded-lg border border-transparent px-2 text-[17px] font-medium text-navy hover:border-slate-200 focus:border-gold focus:outline-none"
        />
        {kind === "page" && page && (
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${page.status === "published" ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
            {page.status === "published" ? "Published" : "Draft"}
          </span>
        )}
        {dirty && <span className="text-xs text-gold-700 max-sm:hidden">Unsaved changes</span>}

        <div className="ml-auto flex items-center gap-2">
          <button type="button" className="icon-btn" aria-label="Undo" onClick={undo} disabled={!history.length}>
            <Undo2 className="h-[18px] w-[18px]" />
          </button>
          <div className="mr-1 flex rounded-full border border-slate-200 p-0.5 max-md:hidden">
            {(["desktop", "mobile"] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-label={`${d} view`}
                aria-pressed={device === d}
                onClick={() => setDevice(d)}
                className={`grid h-8 w-9 place-items-center rounded-full ${device === d ? "bg-navy text-white" : "text-slate-500"}`}
              >
                {d === "desktop" ? <Monitor className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-outline" onClick={save} disabled={saving || !dirty}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {kind === "page" ? "Save draft" : "Save block"}
          </button>
          {kind === "page" && (
            <>
              <button type="button" className="btn btn-outline" onClick={preview}>
                Preview <ExternalLink className="h-4 w-4" />
              </button>
              <button type="button" className="btn btn-gold" onClick={publish} disabled={publishing}>
                {publishing && <Loader2 className="h-4 w-4 animate-spin" />}
                {page?.status === "published" ? "Update" : "Publish"}
              </button>
            </>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <TreePanel
          title={name || "Untitled"}
          tree={tree}
          blocks={blocks}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onDelete={(id) => {
            commit(removeNode(tree, id));
            setSelectedId(null);
          }}
          onMove={move}
        />

        {/* Canvas */}
        <div className="min-w-0 flex-1 overflow-auto bg-slate-100 p-6" onClick={() => setSelectedId(null)}>
          <div
            className={`lp-editing mx-auto min-h-full overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200 transition-[max-width] ${
              device === "mobile" ? "max-w-[390px]" : "max-w-[1200px]"
            }`}
          >
            {tree.length === 0 && kind === "page" ? (
              <div className="grid min-h-[420px] place-items-center p-10 text-center">
                <div>
                  <p className="text-lg font-medium text-navy">Your page will appear here</p>
                  <p className="mt-1 text-sm text-slate-500">Describe it in the chat, paste a URL or attach a document.</p>
                </div>
              </div>
            ) : (
              <PageRenderer
                tree={tree}
                typography={typography}
                blocks={blocks}
                includeGlobalBlocks={kind === "page"}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onEdit={(id, patch) => commit(updateNode(tree, id, patch))}
              />
            )}
          </div>
        </div>

        {/* Right panel */}
        <aside className="flex w-[360px] shrink-0 flex-col border-l border-slate-200 bg-white max-md:w-[300px]">
          <div className="max-h-[45%] overflow-y-auto border-b border-slate-200 p-4">
            {selected ? (
              <PropsPanel
                node={selected}
                customStyles={typography.customStyles}
                onChange={(patch) => commit(updateNode(tree, selected.id, patch))}
              />
            ) : kind === "page" && page ? (
              <div className="space-y-4">
                <p className="text-xs font-medium uppercase tracking-wide text-gold-700">Page settings</p>
                <div>
                  <label htmlFor="slug" className="label">Page URL</label>
                  <div className="flex items-center rounded-lg border border-slate-300 focus-within:border-gold">
                    <span className="pl-3 text-sm text-slate-500">/p/</span>
                    <input
                      id="slug"
                      className="h-10 min-w-0 flex-1 rounded-r-lg px-1 text-sm outline-none"
                      value={page.slug}
                      onChange={(e) => {
                        setPage({ ...page, slug: e.target.value });
                        setDirty(true);
                      }}
                    />
                  </div>
                </div>
                <button type="button" className="btn btn-outline w-full" onClick={copyPreviewLink}>
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied" : "Copy preview link"}
                </button>
                <p className="text-xs text-slate-500">Click any part of the page to edit it, or ask the AI below.</p>
              </div>
            ) : block ? (
              <div className="space-y-4">
                <p className="text-xs font-medium uppercase tracking-wide text-gold-700">Block settings</p>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-navy"
                    checked={block.global}
                    onChange={(e) => {
                      setBlock({ ...block, global: e.target.checked });
                      setDirty(true);
                    }}
                  />
                  Add to every page automatically
                </label>
                <div>
                  <label htmlFor="pos" className="label">Position</label>
                  <select
                    id="pos"
                    className="input"
                    value={block.position}
                    onChange={(e) => {
                      setBlock({ ...block, position: e.target.value as Block["position"] });
                      setDirty(true);
                    }}
                  >
                    <option value="top">Top of page</option>
                    <option value="bottom">Bottom of page</option>
                  </select>
                </div>
              </div>
            ) : null}
          </div>
          <ChatPanel messages={messages} busy={busy} imageStatus={imageStatus} pendingImages={imageStatus ? 0 : pendingCount} onGenerateImages={() => void fillImages(Infinity)} hasSelection={!!selected} kind={kind} autoOpen={source} onSend={send} />
        </aside>
      </div>
    </div>
  );
}

/** Image nodes still waiting for a picture, in page order (hero first). Images inside 3–4 column grids get a smaller card shape. */
function pendingImages(tree: PageNode[]) {
  const out: { id: string; prompt: string; shape: "wide" | "card" }[] = [];
  const walk = (nodes: PageNode[], inCardGrid: boolean) => {
    for (const n of nodes) {
      const prompt = (n.imagePrompt || n.alt || "").trim();
      if (n.type === "image" && !n.src && prompt) out.push({ id: n.id, prompt, shape: inCardGrid ? "card" : "wide" });
      if (n.children) walk(n.children, inCardGrid || (n.type === "div" && (n.columns ?? 0) >= 3));
    }
  };
  walk(tree, false);
  return out;
}
