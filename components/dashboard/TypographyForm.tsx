"use client";

import { useState } from "react";
import { ChevronDown, Loader2, Plus, RotateCcw, Trash2 } from "lucide-react";
import type { ColorDef, CustomTextStyle, FontDef, TextStyle, TextStyleKey, Typography } from "@/lib/types";
import {
  DEFAULT_TEXT_STYLES, HEX, TEXT_CASES, TEXT_STYLES, WEIGHTS,
  colorChoices, colorFor, fontChoices, fontFamilyFor, newCustomStyle, resolveCustomStyles, resolveTextStyles,
  type ColorChoice, type FontChoice,
} from "@/lib/typography";
import { FontLinks, PageRenderer } from "@/components/renderer/PageRenderer";

const FONTS = [
  "Inter", "Roboto", "Open Sans", "Lato", "Montserrat", "Poppins", "Raleway", "Nunito", "Work Sans",
  "DM Sans", "Manrope", "Plus Jakarta Sans", "Source Sans 3", "Playfair Display", "Merriweather",
  "Lora", "Libre Baskerville", "Cormorant Garamond", "Space Grotesk", "Outfit",
];

const COLOR_FIELDS: { key: keyof Typography["colors"]; label: string; hint: string }[] = [
  { key: "primary", label: "Primary", hint: "Main buttons, strong sections" },
  { key: "secondary", label: "Secondary", hint: "Accents, soft backgrounds" },
  { key: "background", label: "Background", hint: "Page background" },
  { key: "text", label: "Text", hint: "Body copy" },
];

const SAMPLE = [
  {
    id: "s1", type: "section" as const, layout: "hero" as const, variant: "secondary" as const,
    children: [
      { id: "s0", type: "eyebrow" as const, text: "Eyebrow label" },
      { id: "s2", type: "h1" as const, text: "Heading 1 looks like this" },
      { id: "s3", type: "p" as const, text: "Text 2 is the intro under a big headline. Every page the AI builds uses these settings." },
      { id: "s4", type: "div" as const, columns: 2 as const, children: [
        { id: "s5", type: "button" as const, text: "Primary button", variant: "primary" as const },
        { id: "s6", type: "button" as const, text: "Secondary", variant: "secondary" as const },
      ] },
    ],
  },
  {
    id: "f1", type: "section" as const, layout: "features" as const, variant: "neutral" as const,
    children: [
      { id: "f2", type: "h2" as const, text: "Heading 2 for section titles" },
      { id: "f3", type: "div" as const, columns: 2 as const, children: [
        { id: "f4", type: "div" as const, children: [
          { id: "f5", type: "h3" as const, text: "Heading 3" },
          { id: "f6", type: "p" as const, text: "Text 1 is for normal paragraphs, like the description inside a card." },
        ] },
        { id: "f7", type: "div" as const, children: [
          { id: "f8", type: "h3" as const, text: "Lists use Text 1" },
          { id: "f9", type: "list" as const, items: ["First point", "Second point"] },
        ] },
      ] },
      { id: "g1", type: "div" as const, columns: 3 as const, children: [
        { id: "g2", type: "h4" as const, text: "Heading 4" },
        { id: "g3", type: "h5" as const, text: "Heading 5" },
        { id: "g4", type: "h6" as const, text: "Heading 6" },
      ] },
      { id: "g5", type: "small" as const, text: "Text 3 is small print: captions, footnotes and disclaimers." },
    ],
  },
  {
    id: "s7", type: "section" as const, layout: "cta" as const, variant: "primary" as const,
    children: [
      { id: "s8", type: "h2" as const, text: "A primary-colour section" },
      { id: "s9", type: "p" as const, text: "Text 2 again, in a call-to-action." },
    ],
  },
];

const FIELDS: { key: Exclude<keyof TextStyle, "weight" | "textTransform">; label: string; unit?: string; step: number; min: number; max: number }[] = [
  { key: "size", label: "Size", unit: "px", step: 1, min: 8, max: 160 },
  { key: "mobileSize", label: "Mobile size", unit: "px", step: 1, min: 8, max: 120 },
  { key: "lineHeight", label: "Line height", step: 0.05, min: 0.8, max: 3 },
  { key: "letterSpacing", label: "Letter spacing", unit: "px", step: 0.1, min: -5, max: 20 },
];

/** The settings written out as CSS, in the shape designers usually hand over. */
function toCss(t: Typography, styles: Record<TextStyleKey, TextStyle>, custom: CustomTextStyle[]) {
  const rule = (name: string, st: TextStyle, withColor: boolean) => {
    const c = colorFor(t, st.color);
    const color = withColor ? `\n  color: ${c === "currentColor" ? "inherit" : c};` : "";
    return `.${name} {\n  font-family: ${fontFamilyFor(t, st.font)};${color}\n  font-size: ${st.size}px;\n  font-weight: ${st.weight};\n  line-height: ${st.lineHeight};\n  letter-spacing: ${st.letterSpacing}px;\n  text-transform: ${st.textTransform};\n}\n@media (max-width: 640px) { .${name} { font-size: ${st.mobileSize}px; } }`;
  };
  const slug = (n: string) => n.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "style";
  return [
    ...TEXT_STYLES.map(({ key, label }) => rule(slug(label), styles[key], key !== "button")),
    ...custom.map((cs) => rule(slug(cs.name), cs, true)),
  ].join("\n\n");
}

export function TypographyForm({ initial }: { initial: Typography }) {
  const [t, setT] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  // Text style whose settings are open (one at a time); the rest show only their name.
  const [openStyle, setOpenStyle] = useState<string | null>(null);

  const setColor = (k: keyof Typography["colors"], v: string) => {
    setT((p) => ({ ...p, colors: { ...p.colors, [k]: v } }));
    setMsg("");
  };

  const newId = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 8)}`;

  const fonts = t.fonts ?? [];
  const setFonts = (next: FontDef[]) => {
    setT((p) => ({ ...p, fonts: next }));
    setMsg("");
  };
  const extraColors = t.extraColors ?? [];
  const setExtraColors = (next: ColorDef[]) => {
    setT((p) => ({ ...p, extraColors: next }));
    setMsg("");
  };
  // How many text styles use a font / colour, so removing one can warn about it.
  const usage = (field: "font" | "color", id: string) =>
    Object.values(resolveTextStyles(t)).filter((st) => st[field] === id).length;

  const styles = resolveTextStyles(t);
  const customStyles = resolveCustomStyles(t);
  const setCustom = (id: string, patch: Partial<CustomTextStyle>) => {
    setT((p) => ({ ...p, customStyles: resolveCustomStyles(p).map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
    setMsg("");
  };
  const addCustom = () => {
    const id = newId("ts");
    setT((p) => ({ ...p, customStyles: [...resolveCustomStyles(p), newCustomStyle(id, `My style ${(p.customStyles?.length ?? 0) + 1}`)] }));
    setOpenStyle(id);
    setMsg("");
  };
  const removeCustom = (cs: CustomTextStyle) => {
    if (!confirm(`Delete the text style "${cs.name}"? Text that uses it goes back to its normal look.`)) return;
    setT((p) => ({ ...p, customStyles: resolveCustomStyles(p).filter((c) => c.id !== cs.id) }));
    if (openStyle === cs.id) setOpenStyle(null);
    setMsg("");
  };
  const fontOpts = fontChoices(t);
  const colorOpts = colorChoices(t);
  const setStyle = (k: TextStyleKey, patch: Partial<TextStyle>) => {
    setT((p) => {
      const cur = resolveTextStyles(p);
      return { ...p, styles: { ...cur, [k]: { ...cur[k], ...patch } } };
    });
    setMsg("");
  };

  async function save() {
    setSaving(true);
    const res = await fetch("/api/typography", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...t, styles, customStyles }) });
    setSaving(false);
    setMsg(res.ok ? "Saved" : (await res.json().catch(() => ({}))).error ?? "Couldn't save");
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <FontLinks typography={t} />
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-8 md:px-8 lg:grid-cols-[380px_1fr]">
          <div className="space-y-10">
            <section>
              <h2 className="text-lg font-medium text-navy">Fonts</h2>
              <p className="mb-5 text-sm text-slate-500">Pick the fonts used on your main website (Google Fonts).</p>
              <div className="space-y-4">
                {(["headingFont", "bodyFont"] as const).map((k) => (
                  <div key={k}>
                    <label htmlFor={k} className="label">{k === "headingFont" ? "Headings" : "Body text"}</label>
                    <input
                      id={k}
                      list="font-list"
                      className="input"
                      value={t[k]}
                      onChange={(e) => setT((p) => ({ ...p, [k]: e.target.value }))}
                    />
                  </div>
                ))}
                <datalist id="font-list">
                  {FONTS.map((f) => <option key={f} value={f} />)}
                </datalist>

                {fonts.map((f, i) => {
                  const used = usage("font", f.id);
                  return (
                    <div key={f.id} className="rounded-xl border border-slate-200 p-3">
                      <div className="flex items-end gap-2">
                        <div className="w-28 shrink-0">
                          <label htmlFor={`fn-${f.id}`} className="block text-xs text-slate-600">Name</label>
                          <input
                            id={`fn-${f.id}`}
                            className="input mt-1 h-10 px-2"
                            placeholder="Accent"
                            maxLength={40}
                            value={f.name}
                            onChange={(e) => setFonts(fonts.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <label htmlFor={`ff-${f.id}`} className="block text-xs text-slate-600">Google font</label>
                          <input
                            id={`ff-${f.id}`}
                            list="font-list"
                            className="input mt-1 h-10 px-2"
                            value={f.family}
                            style={{ fontFamily: `"${f.family}", system-ui` }}
                            onChange={(e) => setFonts(fonts.map((x, j) => (j === i ? { ...x, family: e.target.value } : x)))}
                          />
                        </div>
                        <button
                          type="button"
                          className="icon-btn h-10 w-10 shrink-0 hover:text-red-700"
                          aria-label={`Remove font ${f.name || f.family}`}
                          title="Remove font"
                          onClick={() => {
                            if (used && !confirm(`${used} text style(s) use this font. They will switch back to their default font. Remove it?`)) return;
                            setFonts(fonts.filter((_, j) => j !== i));
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      {used > 0 && <p className="mt-2 text-xs text-slate-500">Used by {used} text style{used > 1 ? "s" : ""}</p>}
                    </div>
                  );
                })}
                <button
                  type="button"
                  className="btn btn-outline w-full"
                  onClick={() => setFonts([...fonts, { id: newId("font"), name: "", family: "Playfair Display" }])}
                >
                  <Plus className="h-4 w-4" /> Add font
                </button>
              </div>
            </section>

            <section>
              <h2 className="text-lg font-medium text-navy">Colours</h2>
              <p className="mb-5 text-sm text-slate-500">Copy these from your main website. The four brand colours style sections and buttons; added colours can be used by text styles below.</p>
              <div className="space-y-4">
                {COLOR_FIELDS.map((c) => (
                  <div key={c.key} className="flex items-center gap-3">
                    <input
                      type="color"
                      aria-label={`${c.label} colour picker`}
                      value={t.colors[c.key]}
                      onChange={(e) => setColor(c.key, e.target.value.toUpperCase())}
                      className="h-11 w-11 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
                    />
                    <div className="min-w-0 flex-1">
                      <label htmlFor={`c-${c.key}`} className="block text-sm font-medium text-slate-700">{c.label}</label>
                      <span className="block text-xs text-slate-500">{c.hint}</span>
                    </div>
                    <input
                      id={`c-${c.key}`}
                      className="input w-28 font-mono uppercase"
                      value={t.colors[c.key]}
                      onChange={(e) => setColor(c.key, e.target.value)}
                      maxLength={7}
                    />
                  </div>
                ))}

                {extraColors.map((c, i) => {
                  const used = usage("color", c.id);
                  return (
                    <div key={c.id} className="flex items-center gap-3">
                      <input
                        type="color"
                        aria-label={`${c.name || "Colour"} picker`}
                        value={HEX.test(c.value) ? c.value : "#000000"}
                        onChange={(e) => setExtraColors(extraColors.map((x, j) => (j === i ? { ...x, value: e.target.value.toUpperCase() } : x)))}
                        className="h-11 w-11 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
                      />
                      <div className="min-w-0 flex-1">
                        <label htmlFor={`cn-${c.id}`} className="sr-only">Colour name</label>
                        <input
                          id={`cn-${c.id}`}
                          className="input h-10 px-2"
                          placeholder="Colour name"
                          maxLength={40}
                          value={c.name}
                          onChange={(e) => setExtraColors(extraColors.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                        />
                        {used > 0 && <span className="mt-1 block text-xs text-slate-500">Used by {used} text style{used > 1 ? "s" : ""}</span>}
                      </div>
                      <label htmlFor={`cv-${c.id}`} className="sr-only">Hex value</label>
                      <input
                        id={`cv-${c.id}`}
                        className="input w-28 font-mono uppercase"
                        value={c.value}
                        maxLength={7}
                        onChange={(e) => setExtraColors(extraColors.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))}
                      />
                      <button
                        type="button"
                        className="icon-btn h-10 w-10 shrink-0 hover:text-red-700"
                        aria-label={`Remove colour ${c.name || c.value}`}
                        title="Remove colour"
                        onClick={() => {
                          if (used && !confirm(`${used} text style(s) use this colour. They will switch back to the default colour. Remove it?`)) return;
                          setExtraColors(extraColors.filter((_, j) => j !== i));
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
                <button
                  type="button"
                  className="btn btn-outline w-full"
                  onClick={() => setExtraColors([...extraColors, { id: newId("color"), name: "", value: "#2E7D5B" }])}
                >
                  <Plus className="h-4 w-4" /> Add colour
                </button>
              </div>
            </section>

            <section>
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-lg font-medium text-navy">Text styles</h2>
                <button
                  type="button"
                  className="text-sm text-slate-500 hover:text-navy"
                  onClick={() => {
                    setT((p) => ({ ...p, styles: structuredClone(DEFAULT_TEXT_STYLES) }));
                    setMsg("");
                  }}
                >
                  Reset all
                </button>
              </div>
              <p className="mb-5 text-sm text-slate-500">Font, colour, size and spacing for each kind of text. Mobile size is used on screens under 640px wide. On primary-colour sections text stays white so it's readable.</p>
              <div className="space-y-2">
                {TEXT_STYLES.map(({ key, label, usedFor }) => (
                  <StyleRow
                    key={key}
                    id={key}
                    label={label}
                    usedFor={usedFor}
                    st={styles[key]}
                    isButton={key === "button"}
                    edited={JSON.stringify(styles[key]) !== JSON.stringify(DEFAULT_TEXT_STYLES[key])}
                    open={openStyle === key}
                    onToggle={() => setOpenStyle(openStyle === key ? null : key)}
                    onChange={(patch) => setStyle(key, patch)}
                    onReset={() => setStyle(key, DEFAULT_TEXT_STYLES[key])}
                    t={t}
                    fontOpts={fontOpts}
                    colorOpts={colorOpts}
                  />
                ))}
              </div>

              <h3 className="mb-2 mt-6 text-sm font-medium text-slate-700">Your text styles</h3>
              {customStyles.length === 0 && (
                <p className="mb-3 text-sm text-slate-500">Make your own, like &quot;Hero title&quot; or &quot;Price&quot;. In the editor, pick it under Text style for any heading, text, button or list.</p>
              )}
              <div className="space-y-2">
                {customStyles.map((cs) => (
                  <StyleRow
                    key={cs.id}
                    id={cs.id}
                    label={cs.name}
                    st={cs}
                    open={openStyle === cs.id}
                    onToggle={() => setOpenStyle(openStyle === cs.id ? null : cs.id)}
                    onChange={(patch) => setCustom(cs.id, patch)}
                    onRename={(name) => setCustom(cs.id, { name })}
                    onDelete={() => removeCustom(cs)}
                    t={t}
                    fontOpts={fontOpts}
                    colorOpts={colorOpts}
                  />
                ))}
              </div>
              <button type="button" className="btn btn-outline mt-3 w-full" onClick={addCustom}>
                <Plus className="h-4 w-4" /> Add text style
              </button>

              <details className="mt-4 rounded-xl border border-slate-200 p-4 text-sm">
                <summary className="cursor-pointer font-medium text-slate-700">View as CSS</summary>
                <pre className="mt-3 overflow-x-auto whitespace-pre text-xs leading-relaxed text-slate-600">{toCss(t, styles, customStyles)}</pre>
              </details>
            </section>

            <section>
              <label htmlFor="radius" className="text-lg font-medium text-navy">Corner roundness</label>
              <div className="mt-3 flex items-center gap-4">
                <input
                  id="radius"
                  type="range"
                  min={0}
                  max={24}
                  value={t.radius}
                  onChange={(e) => setT((p) => ({ ...p, radius: Number(e.target.value) }))}
                  className="flex-1 accent-gold"
                />
                <span className="w-12 text-right text-sm tabular-nums text-slate-600">{t.radius}px</span>
              </div>
            </section>
          </div>

          <div>
            <p className="mb-3 text-sm font-medium text-slate-700">Live preview</p>
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <PageRenderer
                tree={
                  customStyles.length
                    ? [
                        ...SAMPLE,
                        {
                          id: "cs-section", type: "section" as const, layout: "plain" as const, variant: "neutral" as const,
                          children: customStyles.map((cs) => ({ id: `cs-${cs.id}`, type: "p" as const, text: cs.name || "Untitled style", textStyle: cs.id })),
                        },
                      ]
                    : SAMPLE
                } typography={t} blocks={[]} includeGlobalBlocks={false} />
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-6 py-3.5 md:px-8">
        {msg && <span className="text-sm text-slate-500">{msg}</span>}
        <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save typography
        </button>
      </div>
    </div>
  );
}

/** One text style: its name (shown in its own look) and, when open, all its settings. */
function StyleRow({
  id,
  label,
  usedFor,
  st,
  isButton = false,
  edited = false,
  open,
  onToggle,
  onChange,
  onReset,
  onRename,
  onDelete,
  t,
  fontOpts,
  colorOpts,
}: {
  id: string;
  label: string;
  usedFor?: string;
  st: TextStyle;
  isButton?: boolean;
  edited?: boolean;
  open: boolean;
  onToggle: () => void;
  onChange: (patch: Partial<TextStyle>) => void;
  onReset?: () => void;
  onRename?: (name: string) => void;
  onDelete?: () => void;
  t: Typography;
  fontOpts: FontChoice[];
  colorOpts: ColorChoice[];
}) {
  const color = colorOpts.find((c) => c.id === st.color)?.value ?? undefined;
  return (
    <div className={`rounded-xl border ${open ? "border-gold" : "border-slate-200"}`}>
      <button
        type="button"
        id={`ts-btn-${id}`}
        aria-expanded={open}
        aria-controls={`ts-panel-${id}`}
        onClick={onToggle}
        className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left hover:bg-slate-50"
      >
        <span className="min-w-0 flex-1">
          <span
            className="block truncate"
            style={{
              fontFamily: fontFamilyFor(t, st.font),
              fontWeight: st.weight,
              fontSize: Math.min(st.size, 26),
              lineHeight: 1.25,
              letterSpacing: st.letterSpacing,
              textTransform: st.textTransform,
              color: isButton ? undefined : color,
            }}
          >
            {label || "Untitled style"}
          </span>
          <span className="mt-0.5 block truncate text-xs text-slate-500">
            {st.size}px · {st.weight} · {fontOpts.find((f) => f.id === st.font)?.family}
            {edited && <span className="ml-2 rounded bg-gold-50 px-1.5 py-0.5 text-gold-700">Edited</span>}
          </span>
        </span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>

      {open && (
        <div id={`ts-panel-${id}`} role="region" aria-labelledby={`ts-btn-${id}`} className="border-t border-slate-100 px-4 pb-4 pt-3">
          {onRename ? (
            <div className="mb-3 flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <label htmlFor={`${id}-name`} className="block text-xs text-slate-600">Style name</label>
                <input
                  id={`${id}-name`}
                  className="input mt-1 h-10 px-2"
                  maxLength={40}
                  value={label}
                  onChange={(e) => onRename(e.target.value)}
                />
              </div>
              {onDelete && (
                <button
                  type="button"
                  className="icon-btn h-10 w-10 shrink-0 hover:text-red-700"
                  aria-label={`Delete text style ${label}`}
                  title="Delete text style"
                  onClick={onDelete}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ) : (
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-xs text-slate-500">{usedFor}</p>
              {edited && onReset && (
                <button type="button" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-navy" onClick={onReset}>
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              )}
            </div>
          )}

          <div className="mb-3 grid grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${id}-font`} className="block text-xs text-slate-600">Font</label>
              <select id={`${id}-font`} className="input mt-1 h-10 px-2" value={st.font} onChange={(e) => onChange({ font: e.target.value })}>
                {fontOpts.map((f) => <option key={f.id} value={f.id}>{f.label}: {f.family}</option>)}
              </select>
            </div>
            {!isButton ? (
              <div>
                <label htmlFor={`${id}-color`} className="block text-xs text-slate-600">Colour</label>
                <div className="mt-1 flex items-center gap-2">
                  <span aria-hidden className="h-6 w-6 shrink-0 rounded-md border border-slate-300" style={{ background: color ?? t.colors.text }} />
                  <select id={`${id}-color`} className="input h-10 px-2" value={st.color} onChange={(e) => onChange({ color: e.target.value })}>
                    {colorOpts.map((c) => <option key={c.id} value={c.id}>{c.id === "inherit" ? "Default" : c.label}</option>)}
                  </select>
                </div>
              </div>
            ) : (
              <p className="self-end pb-2 text-xs text-slate-500">Button colours come from the button style (primary / secondary).</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor={`${id}-weight`} className="block text-xs text-slate-600">Weight</label>
              <select id={`${id}-weight`} className="input mt-1 h-10 px-2" value={st.weight} onChange={(e) => onChange({ weight: Number(e.target.value) })}>
                {WEIGHTS.map((w) => <option key={w} value={w}>{w}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={`${id}-case`} className="block text-xs text-slate-600">Text case</label>
              <select
                id={`${id}-case`}
                className="input mt-1 h-10 px-2"
                value={st.textTransform}
                onChange={(e) => onChange({ textTransform: e.target.value as TextStyle["textTransform"] })}
              >
                {TEXT_CASES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            {FIELDS.map((f) => (
              <div key={f.key}>
                <label htmlFor={`${id}-${f.key}`} className="block text-xs text-slate-600">
                  {f.label}{f.unit ? ` (${f.unit})` : ""}
                </label>
                <input
                  id={`${id}-${f.key}`}
                  type="number"
                  inputMode="decimal"
                  className="input mt-1 h-10 px-2 tabular-nums"
                  step={f.step}
                  min={f.min}
                  max={f.max}
                  value={st[f.key]}
                  onChange={(e) => {
                    const v = e.target.valueAsNumber;
                    if (!Number.isNaN(v)) onChange({ [f.key]: v });
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
