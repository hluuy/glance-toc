import { parser } from "@lezer/markdown";
import type { CachedMetadata } from "obsidian";

export type Heading = { line: number; level: number; label: string };
export function plain(raw: string) {
  return raw
    .replace(
      /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
      (_, target: string, alias: string | undefined) => alias ?? target,
    )
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/(\*\*|__|~~|\*|`+)(.+?)\1/g, "$2")
    .replace(/(^|\s)_([^_]+)_(?=\s|$)/g, "$1$2")
    .trim();
}

// Only parse the editor snapshot when the disk cache is behind.
export function outline(
  text: string,
  cache?: CachedMetadata | null,
): Heading[] {
  const lines = text.split("\n");
  const found: Heading[] = [];
  let start = 0;
  if (lines[0]?.trim() === "---") {
    const end = lines.findIndex((s, i) => i > 0 && /^(---|\.\.\.)\s*$/.test(s));
    if (end > 0) start = end + 1;
  }
  if (cache) {
    const excluded = (cache.sections ?? []).filter((s) =>
      ["list", "blockquote", "code", "yaml", "callout"].includes(s.type),
    );
    let i = 0;
    for (const h of cache.headings ?? []) {
      const line = h.position.start.line;
      while (i < excluded.length && excluded[i].position.end.line < line) i++;
      if (
        line < start ||
        line >= lines.length ||
        excluded[i]?.position.start.line <= line ||
        /^\s*>/.test(lines[line])
      )
        continue;
      found.push({ line, level: h.level, label: plain(h.heading) });
    }
    return found;
  }
  const source = lines.slice(start).join("\n");
  let line = start,
    offset = 0;
  for (let n = parser.parse(source).topNode.firstChild; n; n = n.nextSibling) {
    if (!/^(ATX|Setext)Heading[1-6]$/.test(n.name)) continue;
    while (offset + lines[line].length < n.from) {
      offset += lines[line].length + 1;
      line++;
    }
    const raw = source.slice(n.from, n.to);
    const title = n.name.startsWith("ATX")
      ? raw.replace(/^#{1,6}(?:\s+|$)/, "").replace(/\s+#+\s*$/, "")
      : raw.split("\n").slice(0, -1).join(" ");
    found.push({ line, level: Number(n.name.slice(-1)), label: plain(title) });
  }
  return found;
}
