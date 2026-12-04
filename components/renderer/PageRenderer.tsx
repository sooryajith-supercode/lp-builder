import type { CSSProperties, ReactNode } from "react";
import type { Block, PageNode, Typography } from "@/lib/types";
import { TEXT_STYLES, colorFor, fontChoices, fontFamilyFor, resolveCustomStyles, resolveTextStyles } from "@/lib/typography";

// Renders a page tree using ONLY the site's typography (CSS variables).
// Used by the editor canvas, the preview route and the published route.

interface Props {
  tree: PageNode[];
  typography: Typography;
  blocks: Block[];
  includeGlobalBlocks?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** Editor only: makes text editable right on the canvas. */
  onEdit?: (id: string, patch: Partial<PageNode>) => void;
}

export function themeVars(t: Typography): CSSProperties {
  const vars: Record<string, string> = {
    "--lp-primary": t.colors.primary,
    "--lp-secondary": t.colors.secondary,
    "--lp-bg": t.colors.background,
    "--lp-text": t.colors.text,
    "--lp-radius": `${t.radius}px`,
    "--lp-font-heading": `"${t.headingFont}", system-ui, sans-serif`,
    "--lp-font-body": `"${t.bodyFont}", system-ui, sans-serif`,
  };
  // Text styles → --lp-h1-size, --lp-h1-size-m, --lp-h1-weight, --lp-h1-lh, --lp-h1-ls, …
  const styles = resolveTextStyles(t);
  for (const { key } of TEXT_STYLES) {
    const st = styles[key];
    vars[`--lp-${key}-size`] = `${st.size}px`;
    vars[`--lp-${key}-size-m`] = `${st.mobileSize}px`;
    vars[`--lp-${key}-weight`] = String(st.weight);
    vars[`--lp-${key}-lh`] = String(st.lineHeight);
    vars[`--lp-${key}-ls`] = `${st.letterSpacing}px`;
    vars[`--lp-${key}-tt`] = st.textTransform;
    vars[`--lp-${key}-font`] = fontFamilyFor(t, st.font);
    vars[`--lp-${key}-color`] = colorFor(t, st.color);
  }
  return vars as CSSProperties;
}

const BASE_WEIGHTS = [400, 500, 600, 700];

function familyHref(font: string, weights: number[]) {
  const fam = encodeURIComponent(font).replace(/%20/g, "+");
  return `https://fonts.googleapis.com/css2?family=${fam}:wght@${weights.join(";")}&display=swap`;
}

/**
 * Google Fonts stylesheets for the site fonts. 400–700 load together; any other weight a text style
 * uses (e.g. 300 or 800) loads on its own, so a weight a font doesn't have can't break the others.
 */
export function googleFontsHrefs(t: Typography): string[] {
  const styles = resolveTextStyles(t);
  const familyOf = new Map(fontChoices(t).map((f) => [f.id, f.family]));
  // Fonts in use: heading + body always, added fonts only when a text style uses them.
  const used = new Set([t.headingFont, t.bodyFont]);
  const extra = new Map<string, Set<number>>();
  for (const st of [...Object.values(styles), ...resolveCustomStyles(t)]) {
    const font = familyOf.get(st.font);
    if (!font) continue;
    used.add(font);
    const w = st.weight;
    if (!BASE_WEIGHTS.includes(w)) {
      if (!extra.has(font)) extra.set(font, new Set());
      extra.get(font)!.add(w);
    }
  }
  const fonts = [...used].filter(Boolean);
  const hrefs = fonts.map((f) => familyHref(f, BASE_WEIGHTS));
  for (const [font, ws] of extra) for (const w of [...ws].sort()) hrefs.push(familyHref(font, [w]));
  return hrefs;
}

/** CSS variables for each custom text style, keyed by id. Applied on elements with `textStyle`. */
function customStyleVars(t: Typography): Record<string, CSSProperties> {
  const out: Record<string, CSSProperties> = {};
  for (const cs of resolveCustomStyles(t)) {
    out[cs.id] = {
      "--ts-font": fontFamilyFor(t, cs.font),
      "--ts-color": colorFor(t, cs.color),
      "--ts-size": `${cs.size}px`,
      "--ts-size-m": `${cs.mobileSize}px`,
      "--ts-weight": String(cs.weight),
      "--ts-lh": String(cs.lineHeight),
      "--ts-ls": `${cs.letterSpacing}px`,
      "--ts-tt": cs.textTransform,
    } as CSSProperties;
  }
  return out;
}

/** Renders the <link> tags for the site fonts. */
export function FontLinks({ typography }: { typography: Typography }) {
  return (
    <>
      {googleFontsHrefs(typography).map((href) => (
        // eslint-disable-next-line @next/next/no-page-custom-font
        <link key={href} rel="stylesheet" href={href} />
      ))}
    </>
  );
}

export function PageRenderer({ tree, typography, blocks, includeGlobalBlocks = true, selectedId, onSelect, onEdit }: Props) {
  const top = includeGlobalBlocks ? blocks.filter((b) => b.global && b.position === "top") : [];
  const bottom = includeGlobalBlocks ? blocks.filter((b) => b.global && b.position === "bottom") : [];
  const ctx: Ctx = { blocks, selectedId, onSelect, onEdit, custom: customStyleVars(typography) };

  return (
    <div className="lp-root" style={themeVars(typography)}>
      {top.map((b) => b.tree.map((n) => <RenderNode key={`${b.id}-${n.id}`} node={n} ctx={{ ...ctx, onSelect: undefined, onEdit: undefined }} />))}
      {tree.map((n) => (
        <RenderNode key={n.id} node={n} ctx={ctx} />
      ))}
      {bottom.map((b) => b.tree.map((n) => <RenderNode key={`${b.id}-${n.id}`} node={n} ctx={{ ...ctx, onSelect: undefined, onEdit: undefined }} />))}
    </div>
  );
}

interface Ctx {
  blocks: Block[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onEdit?: (id: string, patch: Partial<PageNode>) => void;
  custom: Record<string, CSSProperties>;
  inFaq?: boolean; // inside a section with layout "faq": question/answer groups become an accordion
}

const HEADINGS = new Set(["h3", "h4", "h5", "h6"]);

/** A FAQ item: a div whose first child is a heading (the question) followed by the answer. */
function isFaqItem(node: PageNode) {
  const kids = node.children ?? [];
  return !node.columns && kids.length >= 2 && HEADINGS.has(kids[0].type);
}

/**
 * Props that make an element editable in place (editor only).
 * Saves on blur or Enter, Escape cancels. The `key` on the element is the text itself,
 * so React remounts it after a save instead of fighting the browser over the edited DOM.
 */
function inlineEdit(original: string, save: ((text: string) => void) | undefined) {
  if (!save) return {};
  return {
    contentEditable: "plaintext-only" as const,
    suppressContentEditableWarning: true,
    spellCheck: true,
    "data-editable": "true",
    onBlur: (e: React.FocusEvent<HTMLElement>) => {
      const text = (e.currentTarget.textContent ?? "").replace(/\s+/g, " ").trim();
      if (text !== original) save(text);
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        e.currentTarget.blur();
      } else if (e.key === "Escape") {
        e.currentTarget.textContent = original;
        e.currentTarget.blur();
      }
    },
  };
}

function RenderNode({ node, ctx }: { node: PageNode; ctx: Ctx }): ReactNode {
  const selectable = ctx.onSelect
    ? {
        "data-node": node.id,
        "data-selected": ctx.selectedId === node.id ? "true" : undefined,
        onClick: (e: React.MouseEvent) => {
          e.stopPropagation();
          e.preventDefault();
          ctx.onSelect!(node.id);
        },
      }
    : {};
  const childCtx = node.type === "section" ? { ...ctx, inFaq: node.layout === "faq" } : ctx;
  const kids = node.children?.map((c) => <RenderNode key={c.id} node={c} ctx={childCtx} />);
  const text = node.text ?? "";
  // A custom text style (if set and still existing) adds .lp-ts and its variables.
  const ts = node.textStyle ? ctx.custom[node.textStyle] : undefined;
  const tsCls = ts ? " lp-ts" : "";
  const edit = inlineEdit(text, ctx.onEdit && ((t: string) => ctx.onEdit!(node.id, { text: t })));

  switch (node.type) {
    case "section":
      return (
        <section
          {...selectable}
          className={`lp-section lp-layout-${node.layout ?? "plain"} lp-bg-${node.variant ?? "neutral"}`}
        >
          <div className="lp-container">{kids}</div>
        </section>
      );
    case "div":
      if (ctx.inFaq && isFaqItem(node)) {
        const [question, ...answer] = node.children!;
        return (
          // Open in the editor so the answer can be edited; closed on the live page until clicked.
          <details {...selectable} className="lp-faq-item" open={ctx.onSelect ? true : undefined}>
            <summary className="lp-faq-q">
              <RenderNode node={question} ctx={ctx} />
            </summary>
            <div className="lp-faq-a">
              {answer.map((c) => (
                <RenderNode key={c.id} node={c} ctx={ctx} />
              ))}
            </div>
          </details>
        );
      }
      return (
        <div {...selectable} className={node.columns ? `lp-grid lp-cols-${node.columns}` : "lp-stack"}>
          {kids}
        </div>
      );
    case "h1":
      return <h1 key={text} {...selectable} {...edit} style={ts} className={"lp-h1" + tsCls}>{node.text}</h1>;
    case "h2":
      return <h2 key={text} {...selectable} {...edit} style={ts} className={"lp-h2" + tsCls}>{node.text}</h2>;
    case "h3":
      return <h3 key={text} {...selectable} {...edit} style={ts} className={"lp-h3" + tsCls}>{node.text}</h3>;
    case "h4":
      return <h4 key={text} {...selectable} {...edit} style={ts} className={"lp-h4" + tsCls}>{node.text}</h4>;
    case "h5":
      return <h5 key={text} {...selectable} {...edit} style={ts} className={"lp-h5" + tsCls}>{node.text}</h5>;
    case "h6":
      return <h6 key={text} {...selectable} {...edit} style={ts} className={"lp-h6" + tsCls}>{node.text}</h6>;
    case "eyebrow":
      return <p key={text} {...selectable} {...edit} style={ts} className={"lp-eyebrow" + tsCls}>{node.text}</p>;
    case "small":
      return <p key={text} {...selectable} {...edit} style={ts} className={"lp-small" + tsCls}>{node.text}</p>;
    case "p":
      return <p key={text} {...selectable} {...edit} style={ts} className={"lp-p" + tsCls}>{node.text}</p>;
    case "button":
      return (
        <a key={text} {...selectable} {...edit} href={safeHref(node.href)} style={ts} className={`lp-btn lp-btn-${node.variant ?? "primary"}${tsCls}`}>
          {node.text}
        </a>
      );
    case "image":
      return node.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img {...selectable} src={node.src} alt={node.alt ?? ""} className="lp-img" />
      ) : (
        <div {...selectable} className="lp-img lp-img-placeholder">{node.alt || "Image"}</div>
      );
    case "list":
      return (
        <ul {...selectable} style={ts} className={"lp-list" + tsCls}>
          {node.items?.map((it, i) => (
            <li
              key={`${i}-${it}`}
              {...inlineEdit(
                it,
                ctx.onEdit &&
                  ((t: string) => ctx.onEdit!(node.id, { items: (node.items ?? []).map((x, j) => (j === i ? t : x)) }))
              )}
            >
              {it}
            </li>
          ))}
        </ul>
      );
    case "block_ref": {
      const b = ctx.blocks.find((x) => x.id === node.blockId);
      if (!b) return null;
      return (
        <div {...selectable} className="lp-block-ref">
          {b.tree.map((n) => (
            <RenderNode key={n.id} node={n} ctx={{ ...ctx, onSelect: undefined }} />
          ))}
        </div>
      );
    }
    default:
      return null;
  }
}

function safeHref(href?: string) {
  if (!href) return "#";
  const h = href.trim();
  if (h.startsWith("#") || h.startsWith("/") || /^https?:\/\//i.test(h) || /^mailto:|^tel:/i.test(h)) return h;
  return "#";
}
