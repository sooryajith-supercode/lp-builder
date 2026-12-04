"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Paperclip, Sparkles } from "lucide-react";
import type { Site } from "@/lib/types";

type Field = { key: keyof Site; label: string; placeholder: string; long?: boolean; type?: string };

const SECTIONS: { title: string; hint: string; fields: Field[] }[] = [
  {
    title: "Business",
    hint: "Who you are. The AI uses this on every page it builds.",
    fields: [
      { key: "companyName", label: "Company name", placeholder: "Acme Pvt Ltd" },
      { key: "name", label: "Website / brand name", placeholder: "Acme" },
      { key: "website", label: "Main website", placeholder: "https://acme.com", type: "url" },
      { key: "logoUrl", label: "Logo URL", placeholder: "https://acme.com/logo.png", type: "url" },
      { key: "description", label: "What you do", placeholder: "Two or three sentences about the business.", long: true },
      { key: "services", label: "Products / services", placeholder: "One per line", long: true },
    ],
  },
  {
    title: "Audience and voice",
    hint: "Who the pages are for and how they should sound.",
    fields: [
      { key: "audience", label: "Target audience", placeholder: "e.g. HR heads at mid-size companies in India", long: true },
      { key: "tone", label: "Tone of voice", placeholder: "e.g. Professional, warm, no jargon" },
    ],
  },
  {
    title: "Contact",
    hint: "Used in buttons, footers and contact sections. Leave empty to show placeholders.",
    fields: [
      { key: "contactEmail", label: "Email", placeholder: "hello@acme.com", type: "email" },
      { key: "phone", label: "Phone", placeholder: "+91 98xxxxxxx", type: "tel" },
      { key: "address", label: "Address", placeholder: "City, State", long: true },
      { key: "socials", label: "Social links", placeholder: "One URL per line", long: true },
    ],
  },
];

export function WebsiteForm({ initial }: { initial: Site }) {
  const [site, setSite] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [importUrl, setImportUrl] = useState(initial.website);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const set = (k: keyof Site, v: string) => {
    setSite((s) => ({ ...s, [k]: v }));
    setSaved(false);
  };

  async function save(e?: React.FormEvent) {
    e?.preventDefault();
    setSaving(true);
    await fetch("/api/site", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(site) });
    setSaving(false);
    setSaved(true);
    router.refresh();
  }

  async function runImport(file?: File) {
    setError("");
    if (!importUrl && !file) {
      setError("Paste your website URL or attach a document first.");
      return;
    }
    setImporting(true);
    const fd = new FormData();
    if (importUrl) fd.append("url", importUrl);
    if (file) fd.append("file", file);
    const res = await fetch("/api/ai/import-site", { method: "POST", body: fd });
    const data = await res.json();
    setImporting(false);
    if (!res.ok) {
      setError(data.error ?? "Import failed.");
      return;
    }
    // Only fill fields that came back non-empty; keep what the user already typed otherwise.
    setSite((s) => {
      const next = { ...s };
      for (const [k, v] of Object.entries(data)) if (typeof v === "string" && v.trim()) (next as Record<string, string>)[k] = v;
      return next;
    });
    setSaved(false);
  }

  return (
    <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-6 py-8 md:px-8">
          {/* AI import */}
          <div className="rounded-xl border border-gold-300 bg-gold-50 p-5">
            <div className="flex items-center gap-2 text-navy">
              <Sparkles className="h-5 w-5 text-gold" aria-hidden />
              <h2 className="font-medium">Fill this in automatically</h2>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Paste your current website or upload a company profile. You can check and edit everything before saving.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <label htmlFor="import-url" className="sr-only">Website URL to import</label>
              <input
                id="import-url"
                className="input min-w-[220px] flex-1"
                placeholder="https://yourwebsite.com"
                value={importUrl}
                onChange={(e) => setImportUrl(e.target.value)}
              />
              <button type="button" className="btn btn-gold" disabled={importing} onClick={() => runImport()}>
                {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {importing ? "Reading…" : "Import"}
              </button>
              <label className="btn btn-outline cursor-pointer">
                <Paperclip className="h-4 w-4" /> Document
                <input
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  className="sr-only"
                  onChange={(e) => e.target.files?.[0] && runImport(e.target.files[0])}
                />
              </label>
            </div>
            {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
          </div>

          {SECTIONS.map((sec) => (
            <section key={sec.title} className="mt-10">
              <h2 className="text-lg font-medium text-navy">{sec.title}</h2>
              <p className="mb-5 text-sm text-slate-500">{sec.hint}</p>
              <div className="grid gap-5 sm:grid-cols-2">
                {sec.fields.map((f) => (
                  <div key={f.key} className={f.long ? "sm:col-span-2" : ""}>
                    <label htmlFor={f.key} className="label">{f.label}</label>
                    {f.long ? (
                      <textarea
                        id={f.key}
                        rows={3}
                        className="textarea"
                        placeholder={f.placeholder}
                        value={site[f.key]}
                        onChange={(e) => set(f.key, e.target.value)}
                      />
                    ) : (
                      <input
                        id={f.key}
                        type={f.type ?? "text"}
                        className="input"
                        placeholder={f.placeholder}
                        value={site[f.key]}
                        onChange={(e) => set(f.key, e.target.value)}
                      />
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-6 py-3.5 md:px-8">
        {saved && <span className="text-sm text-slate-500">Saved</span>}
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save details
        </button>
      </div>
    </form>
  );
}
