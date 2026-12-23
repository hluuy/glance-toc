import { parser } from "@lezer/markdown";
import type { CachedMetadata } from "obsidian";

export type Heading = { line: number; level: number; label: string };
export function plain(raw: string) {
  const literals: string[] = [];
  const safe = raw.replace(
    /(`+)(.+?)\1|\uE000|\\([!-/:-@[-`{-~])/g,
    (_, ticks: string, code: string, escaped: string) =>
      "\uE000" + (literals.push(ticks ? code : (escaped ?? _)) - 1) + "\uE000",
  );
  return safe
    .replace(
      /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
      (_, target: string, alias: string | undefined) => alias ?? target,
    )
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/(\*\*\*|___|\*\*|__|~~|==|\*)(.+?)\1/g, "$2")
    .replace(/(^|\s)_([^_]+)_(?=\s|$)/g, "$1$2")
    .replace(
      /&(amp|gt|lt|quot|apos|nbsp|#\d+|#x[\da-fA-F]+);/g,
      (raw: string, key: string) => {
        const named: Record<string, string> = {
          amp: "&",
          gt: ">",
          lt: "<",
          quot: '"',
          apos: "'",
          nbsp: "\u00a0",
        };
        if (key[0] !== "#") return named[key];
        const n =
          key[1] === "x" ? parseInt(key.slice(2), 16) : Number(key.slice(1));
        return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : raw;
      },
    )
    .replace(/\uE000(\d+)\uE000/g, (_, id: string) => literals[Number(id)])
    .trim();
}

// Use Lezer's container-aware code ranges, including fences nested in lists
// and quotes. Replace text in place so heading offsets still match the editor.
function maskBlocks(source: string, tree: ReturnType<typeof parser.parse>) {
  if (!source.includes("%%") && !source.includes("$$")) return source;
  const code: { from: number; to: number }[] = [];
  tree.iterate({
    enter(node) {
      if (["CodeBlock", "FencedCode", "InlineCode"].includes(node.name)) {
        code.push({ from: node.from, to: node.to });
        return false;
      }
    },
  });
  const tokens: { at: number; marker: string; alone: boolean }[] = [];
  let range = 0,
    offset = 0;
  for (const line of source.split("\n")) {
    for (const match of line.matchAll(/\\.|%%|\$\$/g)) {
      const marker = match[0];
      if (marker.startsWith("\\")) continue;
      const at = offset + match.index;
      while (range < code.length && code[range].to <= at) range++;
      if (range < code.length && code[range].from <= at) continue;
      tokens.push({ at, marker, alone: line.trim() === marker });
    }
    offset += line.length + 1;
  }
  // Pair before masking. Only a standalone opener may consume the rest of
  // the document. A literal in prose must not steal a later block opener.
  const next = new Map<string, number>();
  const closing: number[] = [];
  for (let i = tokens.length - 1; i >= 0; i--) {
    const { marker } = tokens[i];
    closing[i] = next.get(marker) ?? -1;
    next.set(marker, i);
  }
  let result = "",
    start = 0;
  for (let i = 0; i < tokens.length; i++) {
    const { at, alone } = tokens[i];
    const j = closing[i];
    if (
      !alone &&
      (j < 0 ||
        (tokens[j].alone && /\n\s*\n/.test(source.slice(at, tokens[j].at))))
    )
      continue;
    const end = j < 0 ? source.length : tokens[j].at + 2;
    result +=
      source.slice(start, at) + source.slice(at, end).replace(/[^\n]/g, " ");
    start = end;
    if (j < 0) break;
    i = j;
  }
  return result + source.slice(start);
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
  const original = lines.slice(start).join("\n");
  const tree = parser.parse(original);
  const source = maskBlocks(original, tree);
  const document = source === original ? tree : parser.parse(source);
  let line = start,
    offset = 0;
  for (let n = document.topNode.firstChild; n; n = n.nextSibling) {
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
