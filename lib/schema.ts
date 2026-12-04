import { z } from "zod";
import type { PageNode } from "./types";

// Zod schema used to validate everything the AI returns before it touches the database.
export const NodeSchema: z.ZodType<PageNode> = z.lazy(() =>
  z.object({
    id: z.string(),
    type: z.enum(["section", "div", "h1", "h2", "h3", "h4", "h5", "h6", "p", "small", "eyebrow", "button", "image", "list", "block_ref"]),
    text: z.string().optional(),
    href: z.string().optional(),
    src: z.string().optional(),
    alt: z.string().optional(),
    imagePrompt: z.string().max(600).optional(),
    items: z.array(z.string()).optional(),
    layout: z.enum(["hero", "features", "cta", "testimonials", "faq", "plain"]).optional(),
    columns: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(),
    variant: z.enum(["primary", "secondary", "neutral"]).optional(),
    blockId: z.string().optional(),
    textStyle: z.string().optional(),
    children: z.array(NodeSchema).optional(),
  })
);

export const TreeSchema = z.array(NodeSchema);

// JSON Schema handed to Claude as a tool input schema (kept in sync with NodeSchema by hand).
const nodeProps = {
  id: { type: "string", description: "Short unique id, e.g. n1, n2" },
  type: {
    type: "string",
    enum: ["section", "div", "h1", "h2", "h3", "h4", "h5", "h6", "p", "small", "eyebrow", "button", "image", "list", "block_ref"],
  },
  text: { type: "string" },
  href: { type: "string" },
  src: { type: "string", description: "Image URL. Leave empty: the image is generated from imagePrompt." },
  alt: { type: "string", description: "Short alt text for the image." },
  imagePrompt: {
    type: "string",
    description: "For images: a detailed English description of the photo to generate (subject, setting, mood, lighting). No text, logos or real people's names.",
  },
  items: { type: "array", items: { type: "string" } },
  layout: { type: "string", enum: ["hero", "features", "cta", "testimonials", "faq", "plain"] },
  columns: { type: "integer", enum: [1, 2, 3, 4] },
  variant: { type: "string", enum: ["primary", "secondary", "neutral"] },
  blockId: { type: "string" },
  textStyle: { type: "string", description: "Optional: id of one of the site's custom text styles." },
} as const;

export const pageToolSchema = {
  type: "object",
  properties: {
    tree: {
      type: "array",
      description: "Top-level nodes of the page, usually sections and block_refs, in order.",
      items: {
        type: "object",
        properties: {
          ...nodeProps,
          children: { type: "array", items: { $ref: "#/$defs/node" } },
        },
        required: ["id", "type"],
      },
    },
    summary: { type: "string", description: "One sentence describing what you built or changed." },
  },
  required: ["tree", "summary"],
  $defs: {
    node: {
      type: "object",
      properties: {
        ...nodeProps,
        children: { type: "array", items: { $ref: "#/$defs/node" } },
      },
      required: ["id", "type"],
    },
  },
};
