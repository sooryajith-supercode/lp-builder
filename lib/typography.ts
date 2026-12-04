import type { ColorDef, CustomTextStyle, FontDef, TextCase, TextStyle, TextStyleKey, Typography } from "./types";

// The text styles a page can use. Each one is applied through CSS variables (--lp-<key>-size, …).
export const TEXT_STYLES: { key: TextStyleKey; label: string; usedFor: string }[] = [
  { key: "h1", label: "Heading 1", usedFor: "Main page headline" },
  { key: "h2", label: "Heading 2", usedFor: "Section titles" },
  { key: "h3", label: "Heading 3", usedFor: "Card and feature titles" },
  { key: "h4", label: "Heading 4", usedFor: "Smaller sub-headings" },
  { key: "h5", label: "Heading 5", usedFor: "Minor headings" },
  { key: "h6", label: "Heading 6", usedFor: "Smallest headings" },
  { key: "eyebrow", label: "Eyebrow", usedFor: "Short label above a heading, e.g. \"Our services\"" },
  { key: "text1", label: "Text 1", usedFor: "Paragraphs and lists" },
  { key: "text2", label: "Text 2", usedFor: "Intro text in hero and call-to-action sections" },
  { key: "text3", label: "Text 3 (small)", usedFor: "Small print, captions, disclaimers" },
  { key: "button", label: "Button", usedFor: "Button labels" },
];

const H = { font: "heading", color: "inherit" } as const;
const B = { font: "body", color: "inherit" } as const;

// Defaults match the look pages had before text styles existed.
export const DEFAULT_TEXT_STYLES: Record<TextStyleKey, TextStyle> = {
  h1: { size: 56, mobileSize: 36, weight: 700, lineHeight: 1.15, letterSpacing: 0, textTransform: "none", ...H },
  h2: { size: 36, mobileSize: 28, weight: 700, lineHeight: 1.15, letterSpacing: 0, textTransform: "none", ...H },
  h3: { size: 20, mobileSize: 18, weight: 600, lineHeight: 1.3, letterSpacing: 0, textTransform: "none", ...H },
  h4: { size: 18, mobileSize: 17, weight: 600, lineHeight: 1.3, letterSpacing: 0, textTransform: "none", ...H },
  h5: { size: 16, mobileSize: 16, weight: 600, lineHeight: 1.35, letterSpacing: 0, textTransform: "none", ...H },
  h6: { size: 14, mobileSize: 14, weight: 600, lineHeight: 1.4, letterSpacing: 0.2, textTransform: "none", ...H },
  eyebrow: { size: 13, mobileSize: 12, weight: 600, lineHeight: 1.4, letterSpacing: 1.5, textTransform: "uppercase", ...B },
  text1: { size: 16, mobileSize: 16, weight: 400, lineHeight: 1.6, letterSpacing: 0, textTransform: "none", ...B },
  text2: { size: 18, mobileSize: 17, weight: 400, lineHeight: 1.6, letterSpacing: 0, textTransform: "none", ...B },
  text3: { size: 14, mobileSize: 13, weight: 400, lineHeight: 1.5, letterSpacing: 0, textTransform: "none", ...B },
  button: { size: 16, mobileSize: 16, weight: 600, lineHeight: 1.2, letterSpacing: 0, textTransform: "none", ...B },
};

export const WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900] as const;

export const TEXT_CASES: { value: TextCase; label: string }[] = [
  { value: "none", label: "Normal" },
  { value: "uppercase", label: "UPPERCASE" },
  { value: "capitalize", label: "Capitalize Each Word" },
  { value: "lowercase", label: "lowercase" },
];

export const BRAND_COLORS = [
  { key: "primary", label: "Primary" },
  { key: "secondary", label: "Secondary" },
  { key: "text", label: "Text" },
  { key: "background", label: "Background" },
] as const;

/* ---------------- Fonts and colours available to text styles ---------------- */

export interface FontChoice {
  id: string;
  label: string;
  family: string;
}

/** Heading font, body font, then the fonts the user added. */
export function fontChoices(t: Pick<Typography, "headingFont" | "bodyFont" | "fonts">): FontChoice[] {
  return [
    { id: "heading", label: "Heading font", family: t.headingFont },
    { id: "body", label: "Body font", family: t.bodyFont },
    ...(t.fonts ?? []).map((f) => ({ id: f.id, label: f.name || f.family, family: f.family })),
  ];
}

export interface ColorChoice {
  id: string;
  label: string;
  value: string | null; // null = inherit
}

/** "Default", the brand colours, then the colours the user added. */
export function colorChoices(t: Pick<Typography, "colors" | "extraColors">): ColorChoice[] {
  return [
    { id: "inherit", label: "Default (section text colour)", value: null },
    ...BRAND_COLORS.map((c) => ({ id: c.key, label: c.label, value: t.colors[c.key] })),
    ...(t.extraColors ?? []).map((c) => ({ id: c.id, label: c.name || c.value, value: c.value })),
  ];
}

/**
 * Saved styles merged over the defaults, so older saved settings still work.
 * A style pointing at a font or colour that was since removed falls back to the default.
 */
export function resolveTextStyles(
  t: Pick<Typography, "styles" | "headingFont" | "bodyFont" | "fonts" | "colors" | "extraColors">
): Record<TextStyleKey, TextStyle> {
  const fonts = new Set(fontChoices(t).map((f) => f.id));
  const colors = new Set(colorChoices(t).map((c) => c.id));
  const out = {} as Record<TextStyleKey, TextStyle>;
  for (const { key } of TEXT_STYLES) {
    const def = DEFAULT_TEXT_STYLES[key];
    const st = { ...def, ...t.styles?.[key] };
    if (!fonts.has(st.font)) st.font = def.font;
    if (!colors.has(st.color)) st.color = def.color;
    out[key] = st;
  }
  return out;
}

/** A new custom style starts as a copy of Text 1. */
export function newCustomStyle(id: string, name: string): CustomTextStyle {
  return { ...DEFAULT_TEXT_STYLES.text1, id, name };
}

/** Custom styles with removed fonts/colours replaced by the defaults. */
export function resolveCustomStyles(
  t: Pick<Typography, "customStyles" | "headingFont" | "bodyFont" | "fonts" | "colors" | "extraColors">
): CustomTextStyle[] {
  const fonts = new Set(fontChoices(t).map((f) => f.id));
  const colors = new Set(colorChoices(t).map((c) => c.id));
  return (t.customStyles ?? []).map((cs) => {
    const st = { ...DEFAULT_TEXT_STYLES.text1, ...cs };
    if (!fonts.has(st.font)) st.font = "body";
    if (!colors.has(st.color)) st.color = "inherit";
    return st;
  });
}

/** The CSS font-family value for a style's font. */
export function fontFamilyFor(t: Parameters<typeof fontChoices>[0], fontId: string) {
  const f = fontChoices(t).find((x) => x.id === fontId) ?? fontChoices(t)[1];
  return `"${f.family}", system-ui, sans-serif`;
}

/** The CSS colour value for a style's colour. "currentColor" = the section's own text colour. */
export function colorFor(t: Parameters<typeof colorChoices>[0], colorId: string) {
  return colorChoices(t).find((c) => c.id === colorId)?.value ?? "currentColor";
}

/* ---------------- Validation (used by the API before saving) ---------------- */

export const HEX = /^#[0-9a-fA-F]{6}$/;
// Font names go into CSS, so only letters, digits and spaces are allowed.
export const FONT_FAMILY = /^[A-Za-z0-9 ]{1,60}$/;
const ID = /^[A-Za-z0-9_-]{1,40}$/;

const LIMITS: Record<"size" | "mobileSize" | "weight" | "lineHeight" | "letterSpacing", [number, number]> = {
  size: [8, 160],
  mobileSize: [8, 120],
  weight: [100, 900],
  lineHeight: [0.8, 3],
  letterSpacing: [-5, 20],
};

function validateFonts(fonts: unknown): string | null {
  if (fonts === undefined) return null;
  if (!Array.isArray(fonts)) return "Fonts must be a list.";
  if (fonts.length > 20) return "You can add up to 20 fonts.";
  const ids = new Set<string>();
  for (const f of fonts as Partial<FontDef>[]) {
    if (!f || typeof f.id !== "string" || !ID.test(f.id) || f.id === "heading" || f.id === "body") return "A font has an invalid id.";
    if (ids.has(f.id)) return "Two fonts have the same id.";
    ids.add(f.id);
    if (typeof f.name !== "string" || f.name.length > 40) return "Font names can be up to 40 characters.";
    if (typeof f.family !== "string" || !FONT_FAMILY.test(f.family.trim())) {
      return `"${String(f.family ?? "")}" isn't a valid font name. Use the Google Fonts name, e.g. Playfair Display.`;
    }
  }
  return null;
}

function validateColors(colors: unknown): string | null {
  if (colors === undefined) return null;
  if (!Array.isArray(colors)) return "Colours must be a list.";
  if (colors.length > 30) return "You can add up to 30 colours.";
  const ids = new Set<string>();
  const reserved = new Set(["inherit", ...BRAND_COLORS.map((c) => c.key)]);
  for (const c of colors as Partial<ColorDef>[]) {
    if (!c || typeof c.id !== "string" || !ID.test(c.id) || reserved.has(c.id)) return "A colour has an invalid id.";
    if (ids.has(c.id)) return "Two colours have the same id.";
    ids.add(c.id);
    if (typeof c.name !== "string" || c.name.length > 40) return "Colour names can be up to 40 characters.";
    if (typeof c.value !== "string" || !HEX.test(c.value)) return `${c.name || "A colour"}: "${String(c.value ?? "")}" isn't a valid colour like #1A2B3C.`;
  }
  return null;
}

function validateStyles(styles: unknown): string | null {
  if (styles === undefined) return null;
  if (!styles || typeof styles !== "object") return "Text styles must be an object.";
  for (const [key, style] of Object.entries(styles as Record<string, unknown>)) {
    const meta = TEXT_STYLES.find((s) => s.key === key);
    if (!meta) return `Unknown text style "${key}".`;
    const err = validateStyleFields(meta.label, style);
    if (err) return err;
  }
  return null;
}

function validateCustomStyles(list: unknown): string | null {
  if (list === undefined) return null;
  if (!Array.isArray(list)) return "Custom text styles must be a list.";
  if (list.length > 30) return "You can add up to 30 text styles.";
  const ids = new Set<string>();
  for (const cs of list as Partial<CustomTextStyle>[]) {
    if (!cs || typeof cs.id !== "string" || !ID.test(cs.id)) return "A text style has an invalid id.";
    if (ids.has(cs.id)) return "Two text styles have the same id.";
    ids.add(cs.id);
    if (typeof cs.name !== "string" || !cs.name.trim() || cs.name.length > 40) return "Every text style needs a name (up to 40 characters).";
    const { id: _id, name: _name, ...fields } = cs;
    const err = validateStyleFields(cs.name, fields);
    if (err) return err;
  }
  return null;
}

function validateStyleFields(label: string, style: unknown): string | null {
  for (const [field, value] of Object.entries((style ?? {}) as Record<string, unknown>)) {
    if (field === "textTransform") {
      if (!TEXT_CASES.some((c) => c.value === value)) return `${label}: text case must be none, uppercase, capitalize or lowercase.`;
      continue;
    }
    if (field === "font" || field === "color") {
      // Unknown ids are allowed (they fall back to the default when shown), but must be plain ids.
      if (typeof value !== "string" || !ID.test(value)) return `${label}: invalid ${field}.`;
      continue;
    }
    const range = LIMITS[field as keyof typeof LIMITS];
    if (!range) return `Unknown setting "${field}" in ${label}.`;
    if (typeof value !== "number" || !Number.isFinite(value) || value < range[0] || value > range[1]) {
      return `${label}: ${field} must be between ${range[0]} and ${range[1]}.`;
    }
  }
  return null;
}

/** Checks everything the Typography screen can save. Returns an error message, or null. */
export function validateTypography(body: Partial<Typography>): string | null {
  for (const v of Object.values(body.colors ?? {})) {
    if (!HEX.test(v)) return `Invalid colour ${v}`;
  }
  for (const k of ["headingFont", "bodyFont"] as const) {
    if (body[k] !== undefined && (typeof body[k] !== "string" || !FONT_FAMILY.test(body[k]!.trim()))) {
      return `"${String(body[k])}" isn't a valid font name. Use the Google Fonts name, e.g. Inter.`;
    }
  }
  return (
    validateFonts(body.fonts) ??
    validateColors(body.extraColors) ??
    validateStyles(body.styles) ??
    validateCustomStyles(body.customStyles)
  );
}
