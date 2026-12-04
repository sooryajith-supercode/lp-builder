import type { PageNode } from "./types";

export function findNode(tree: PageNode[], id: string): PageNode | null {
  for (const n of tree) {
    if (n.id === id) return n;
    if (n.children) {
      const hit = findNode(n.children, id);
      if (hit) return hit;
    }
  }
  return null;
}

export function updateNode(tree: PageNode[], id: string, patch: Partial<PageNode>): PageNode[] {
  return tree.map((n) =>
    n.id === id
      ? { ...n, ...patch }
      : n.children
        ? { ...n, children: updateNode(n.children, id, patch) }
        : n
  );
}

export function replaceNode(tree: PageNode[], id: string, next: PageNode): PageNode[] {
  return tree.map((n) =>
    n.id === id ? next : n.children ? { ...n, children: replaceNode(n.children, id, next) } : n
  );
}

export function removeNode(tree: PageNode[], id: string): PageNode[] {
  return tree
    .filter((n) => n.id !== id)
    .map((n) => (n.children ? { ...n, children: removeNode(n.children, id) } : n));
}

export function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 60) || "page"
  );
}

export function nodeLabel(n: PageNode): string {
  if (n.type === "section") return `section${n.layout && n.layout !== "plain" ? ` · ${n.layout}` : ""}`;
  if (n.type === "block_ref") return `block`;
  return n.type;
}
