"use client";

import { useEffect, useRef, useState } from "react";
import { Link2, Loader2, Paperclip, Send, Sparkles, X } from "lucide-react";

export interface ChatMsg {
  role: "user" | "ai" | "error";
  text: string;
}

export function ChatPanel({
  messages,
  busy,
  imageStatus,
  pendingImages = 0,
  onGenerateImages,
  hasSelection,
  kind,
  autoOpen,
  onSend,
}: {
  messages: ChatMsg[];
  busy: boolean;
  imageStatus?: string;
  pendingImages?: number;
  onGenerateImages?: () => void;
  hasSelection: boolean;
  kind: "page" | "block";
  autoOpen?: "url" | "doc";
  onSend: (input: { prompt: string; url: string; file: File | null; onlySelected: boolean }) => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [url, setUrl] = useState("");
  const [showUrl, setShowUrl] = useState(autoOpen === "url");
  const [file, setFile] = useState<File | null>(null);
  const [onlySelected, setOnlySelected] = useState(true);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const urlRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoOpen === "url") urlRef.current?.focus();
    if (autoOpen === "doc") fileRef.current?.click();
  }, [autoOpen]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy, imageStatus]);

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    if (!prompt.trim() && !url.trim() && !file) {
      setError("Type what you want, paste a link, or attach a document.");
      return;
    }
    setError("");
    onSend({ prompt: prompt.trim(), url: url.trim(), file, onlySelected: hasSelection && onlySelected });
    setPrompt("");
    setUrl("");
    setFile(null);
    setShowUrl(false);
  }

  const suggestions =
    kind === "block"
      ? ["A navbar with logo, 4 links and a Contact button", "A 3-column footer with contact details and social links"]
      : [
          "Build a landing page for our main service with a contact form section",
          "Add a FAQ section with 5 common questions",
          "Make the hero headline shorter and punchier",
        ];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-sm font-medium text-navy">
              <Sparkles className="h-4 w-4 text-gold" aria-hidden /> Try asking
            </p>
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setPrompt(s)}
                className="block w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-sm text-slate-700 hover:border-gold hover:bg-gold-50"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[90%] rounded-2xl px-3.5 py-2 text-sm ${
              m.role === "user"
                ? "ml-auto bg-navy text-white"
                : m.role === "error"
                  ? "bg-red-50 text-red-800"
                  : "bg-slate-100 text-slate-800"
            }`}
          >
            {m.text}
          </div>
        ))}
        {busy && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-gold" /> Building… this can take up to a minute
          </div>
        )}
        {imageStatus && (
          <div className="flex items-center gap-2 text-sm text-slate-500" role="status">
            <Loader2 className="h-4 w-4 animate-spin text-gold" /> {imageStatus}
          </div>
        )}
        {!busy && pendingImages > 0 && onGenerateImages && (
          <button type="button" className="btn btn-secondary w-full justify-center" onClick={onGenerateImages}>
            <Sparkles className="h-4 w-4" /> Generate {pendingImages} missing image{pendingImages > 1 ? "s" : ""}
          </button>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="border-t border-slate-200 p-3">
        {hasSelection && (
          <label className="mb-2 flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={onlySelected} onChange={(e) => setOnlySelected(e.target.checked)} className="accent-navy" />
            Only change the selected element
          </label>
        )}
        {showUrl && (
          <div className="mb-2">
            <label htmlFor="chat-url" className="sr-only">Website URL</label>
            <input
              ref={urlRef}
              id="chat-url"
              className="input"
              placeholder="Paste a website URL to use as source"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
        )}
        {file && (
          <div className="mb-2 flex items-center gap-2 rounded-lg bg-gold-50 px-3 py-1.5 text-xs text-navy">
            <Paperclip className="h-3.5 w-3.5" aria-hidden />
            <span className="truncate">{file.name}</span>
            <button type="button" onClick={() => setFile(null)} aria-label="Remove document" className="ml-auto">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        <label htmlFor="chat-prompt" className="sr-only">Describe what you want</label>
        <textarea
          id="chat-prompt"
          rows={3}
          className="textarea resize-none"
          placeholder={kind === "block" ? "Describe the block…" : "Describe your page, or what to change…"}
          value={prompt}
          onChange={(e) => {
            setPrompt(e.target.value);
            setError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
        {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
        <div className="mt-2 flex items-center gap-1">
          <button
            type="button"
            className={`icon-btn h-9 w-9 ${showUrl ? "bg-gold-50 text-navy" : ""}`}
            aria-label="Add a URL"
            title="Add a URL"
            onClick={() => setShowUrl((s) => !s)}
          >
            <Link2 className="h-4 w-4" />
          </button>
          <button type="button" className="icon-btn h-9 w-9" aria-label="Attach a document" title="Attach PDF or Word" onClick={() => fileRef.current?.click()}>
            <Paperclip className="h-4 w-4" />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,.txt,.md"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <button type="submit" className="btn btn-primary ml-auto h-9" disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Send
          </button>
        </div>
      </form>
    </div>
  );
}
