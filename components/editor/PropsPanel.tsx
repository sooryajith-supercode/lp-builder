"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import type { CustomTextStyle, PageNode } from "@/lib/types";

const TEXT_TYPES = ["h1", "h2", "h3", "h4", "h5", "h6", "eyebrow", "p", "small", "button"];

// Text elements can be switched to another text style without losing their words.
const STYLE_OPTIONS: { type: PageNode["type"]; label: string }[] = [
  { type: "h1", label: "Heading 1" },
  { type: "h2", label: "Heading 2" },
  { type: "h3", label: "Heading 3" },
  { type: "h4", label: "Heading 4" },
  { type: "h5", label: "Heading 5" },
  { type: "h6", label: "Heading 6" },
  { type: "eyebrow", label: "Eyebrow" },
  { type: "p", label: "Text (paragraph)" },
  { type: "small", label: "Text 3 (small)" },
];

export function PropsPanel({
  node,
  onChange,
  customStyles = [],
}: {
  node: PageNode;
  onChange: (patch: Partial<PageNode>) => void;
  customStyles?: CustomTextStyle[];
}) {
  // A custom style that was deleted no longer counts.
  const activeCustom = customStyles.find((c) => c.id === node.textStyle);
  const isTextNode = STYLE_OPTIONS.some((o) => o.type === node.type);
  const canUseCustom = isTextNode || node.type === "button" || node.type === "list";
  return (
    <div className="space-y-4">
      <p className="text-xs font-medium uppercase tracking-wide text-gold-700">Selected: {node.type}</p>

      {canUseCustom && (isTextNode || customStyles.length > 0) && (
        <div>
          <label htmlFor="p-type" className="label">Text style</label>
          <select
            id="p-type"
            className="input"
            value={activeCustom ? `custom:${activeCustom.id}` : isTextNode ? node.type : ""}
            onChange={(e) => {
              const v = e.target.value;
              if (v.startsWith("custom:")) onChange({ textStyle: v.slice(7) });
              else if (v === "") onChange({ textStyle: undefined });
              else onChange({ type: v as PageNode["type"], textStyle: undefined });
            }}
          >
            {isTextNode ? (
              <optgroup label="Built-in styles">
                {STYLE_OPTIONS.map((o) => (
                  <option key={o.type} value={o.type}>{o.label}</option>
                ))}
              </optgroup>
            ) : (
              <option value="">{node.type === "button" ? "Button (default)" : "Text 1 (default)"}</option>
            )}
            {customStyles.length > 0 && (
              <optgroup label="Your styles">
                {customStyles.map((c) => (
                  <option key={c.id} value={`custom:${c.id}`}>{c.name}</option>
                ))}
              </optgroup>
            )}
          </select>
          {activeCustom && isTextNode && (
            <p className="mt-1 text-xs text-slate-500">Looks like &quot;{activeCustom.name}&quot;. Choose a built-in style to go back.</p>
          )}
        </div>
      )}

      {TEXT_TYPES.includes(node.type) && (
        <div>
          <label htmlFor="p-text" className="label">Text</label>
          <textarea id="p-text" rows={node.type === "p" ? 4 : 2} className="textarea" value={node.text ?? ""} onChange={(e) => onChange({ text: e.target.value })} />
        </div>
      )}

      {node.type === "button" && (
        <>
          <div>
            <label htmlFor="p-href" className="label">Link</label>
            <input id="p-href" className="input" placeholder="#contact or https://…" value={node.href ?? ""} onChange={(e) => onChange({ href: e.target.value })} />
          </div>
          <Select id="p-variant" label="Style" value={node.variant ?? "primary"} options={["primary", "secondary", "neutral"]} onChange={(v) => onChange({ variant: v as PageNode["variant"] })} />
        </>
      )}

      {node.type === "section" && (
        <>
          <Select id="p-layout" label="Layout" value={node.layout ?? "plain"} options={["hero", "features", "cta", "testimonials", "faq", "plain"]} onChange={(v) => onChange({ layout: v as PageNode["layout"] })} />
          <Select id="p-bg" label="Background" value={node.variant ?? "neutral"} options={["neutral", "secondary", "primary"]} onChange={(v) => onChange({ variant: v as PageNode["variant"] })} />
        </>
      )}

      {node.type === "div" && (
        <Select
          id="p-cols"
          label="Columns"
          value={String(node.columns ?? "stack")}
          options={["stack", "2", "3", "4"]}
          onChange={(v) => onChange({ columns: v === "stack" ? undefined : (Number(v) as PageNode["columns"]) })}
        />
      )}

      {node.type === "image" && <ImageFields node={node} onChange={onChange} />}

      {node.type === "list" && (
        <div>
          <label htmlFor="p-items" className="label">Items (one per line)</label>
          <textarea id="p-items" rows={5} className="textarea" value={(node.items ?? []).join("\n")} onChange={(e) => onChange({ items: e.target.value.split("\n") })} />
        </div>
      )}

      {node.type === "block_ref" && <p className="text-sm text-slate-500">This is a reusable block. Edit it from the Blocks screen.</p>}
    </div>
  );
}

function Select({ id, label, value, options, onChange }: { id: string; label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <select id={id} className="input capitalize" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </div>
  );
}

/** Image settings: generate a picture from a description, or paste your own URL. */
function ImageFields({ node, onChange }: { node: PageNode; onChange: (patch: Partial<PageNode>) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const prompt = node.imagePrompt ?? node.alt ?? "";

  async function generate() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/ai/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Image generation failed.");
      onChange({ src: data.src, imagePrompt: prompt });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Image generation failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div>
        <label htmlFor="p-prompt" className="label">Describe the image</label>
        <textarea
          id="p-prompt"
          rows={3}
          className="textarea"
          placeholder="e.g. Bright modern dental clinic reception with plants, morning light"
          value={prompt}
          onChange={(e) => onChange({ imagePrompt: e.target.value })}
        />
        <button type="button" className="btn btn-primary mt-2 w-full justify-center" disabled={busy || !prompt.trim()} onClick={generate}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {busy ? "Generating… (up to a minute)" : node.src ? "Generate a new image" : "Generate image"}
        </button>
        {error && <p className="mt-1 text-sm text-red-600" role="alert">{error}</p>}
      </div>
      <div>
        <label htmlFor="p-src" className="label">Or use your own image URL</label>
        <input id="p-src" className="input" placeholder="https://…" value={node.src ?? ""} onChange={(e) => onChange({ src: e.target.value })} />
      </div>
      <div>
        <label htmlFor="p-alt" className="label">Alt text (for screen readers and Google)</label>
        <input id="p-alt" className="input" value={node.alt ?? ""} onChange={(e) => onChange({ alt: e.target.value })} />
      </div>
    </>
  );
}
