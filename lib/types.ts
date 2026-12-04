// Core data model. The AI only ever produces `PageNode` trees — never raw HTML.

export type NodeType =
  | "section"
  | "div"
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"
  | "small"
  | "eyebrow"
  | "p"
  | "button"
  | "image"
  | "list"
  | "block_ref";

export type SectionLayout = "hero" | "features" | "cta" | "testimonials" | "faq" | "plain";
export type Variant = "primary" | "secondary" | "neutral";

export interface PageNode {
  id: string;
  type: NodeType;
  text?: string;
  href?: string;
  src?: string;
  alt?: string;
  imagePrompt?: string; // for "image": what to generate (written by the AI, editable in the editor)
  items?: string[]; // for "list"
  layout?: SectionLayout; // for "section"
  columns?: 1 | 2 | 3 | 4; // for "div" grids
  variant?: Variant; // buttons, sections (background)
  blockId?: string; // for "block_ref"
  textStyle?: string; // id of a custom text style (Typography → Text styles), overrides the built-in look
  children?: PageNode[];
}

export interface Site {
  name: string;
  companyName: string;
  logoUrl: string;
  website: string;
  description: string;
  services: string;
  audience: string;
  tone: string;
  contactEmail: string;
  phone: string;
  address: string;
  socials: string;
}

export type TextStyleKey = "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "eyebrow" | "text1" | "text2" | "text3" | "button";

export type TextCase = "none" | "uppercase" | "capitalize" | "lowercase";

export interface TextStyle {
  size: number; // px, desktop
  mobileSize: number; // px, narrow screens (under 640px)
  weight: number; // 100–900
  lineHeight: number; // unitless, e.g. 1.2
  letterSpacing: number; // px
  textTransform: TextCase;
  /** "heading", "body" or the id of an added font. */
  font: string;
  /** "inherit" (section's text colour), a brand colour key, or the id of an added colour. Not used by buttons. */
  color: string;
}

/** A text style created on the Typography screen. Text elements use it via `textStyle`. */
export interface CustomTextStyle extends TextStyle {
  id: string;
  name: string; // e.g. "Hero title", "Price"
}

/** A font added on the Typography screen (Google Fonts family). */
export interface FontDef {
  id: string;
  name: string; // shown in the dashboard, e.g. "Accent"
  family: string; // Google Fonts family, e.g. "Playfair Display"
}

/** A colour added on the Typography screen. */
export interface ColorDef {
  id: string;
  name: string; // e.g. "Accent green"
  value: string; // #RRGGBB
}

export interface Typography {
  headingFont: string;
  bodyFont: string;
  /** Extra fonts added by the user (besides headingFont and bodyFont). */
  fonts?: FontDef[];
  /** Extra colours added by the user (besides the four brand colours). */
  extraColors?: ColorDef[];
  /** Text styles created by the user. */
  customStyles?: CustomTextStyle[];
  /** Per-style text settings. Missing styles fall back to DEFAULT_TEXT_STYLES (lib/typography.ts). */
  styles?: Partial<Record<TextStyleKey, Partial<TextStyle>>>;
  colors: {
    primary: string;
    secondary: string;
    background: string;
    text: string;
  };
  radius: number;
}

export interface Block {
  id: string;
  name: string;
  type: "navbar" | "footer" | "footnote" | "custom";
  global: boolean; // added to every page automatically
  position: "top" | "bottom";
  tree: PageNode[];
  updatedAt: string;
}

export type PageStatus = "draft" | "published";

export interface Page {
  id: string;
  name: string;
  slug: string;
  type: "landing" | "thank-you" | "other";
  status: PageStatus;
  live: boolean; // the "Active" toggle — published page is reachable
  draft: PageNode[];
  published: PageNode[] | null;
  previewToken: string;
  visits: number;
  createdAt: string;
  updatedAt: string;
}

export interface DB {
  site: Site;
  typography: Typography;
  blocks: Block[];
  pages: Page[];
}
