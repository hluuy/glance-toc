import { ui } from "./locale.ts";
import {
  MarkdownView,
  Notice,
  type MarkdownPostProcessorContext,
  type TFile,
} from "obsidian";
import { preceding } from "./measure.ts";
import type { Heading } from "./headings.ts";

type Source = { file: TFile; ctx: MarkdownPostProcessorContext };
export type Sections = WeakMap<HTMLElement, Source>;
export function parents(headings: Heading[]) {
  const stack: number[] = [];
  return headings.map((h, i) => {
    while (stack.length && headings[stack[stack.length - 1]].level >= h.level)
      stack.pop();
    const parent = stack.at(-1) ?? -1;
    stack.push(i);
    return parent;
  });
}

export class Reading {
  private generation = 0;
  private frame = 0;
  private win: Window;
  private blocks: {
    el: HTMLElement;
    line: number;
    heading: HTMLElement | null;
  }[] = [];
  private stale = true;
  constructor(
    private view: MarkdownView,
    private scroll: HTMLElement,
    private sections: Sections,
  ) {
    this.win = scroll.win;
  }
  private positions = new WeakMap<
    HTMLElement,
    { source: Source; line: number }
  >();
  // Preview reuses section elements across edits and virtual scrolling.
  resetPositions() {
    this.positions = new WeakMap();
    this.invalidate();
  }
  invalidate() {
    this.stale = true;
  }
  needsMapping() {
    return (
      !!this.scroll.querySelector(
        ".markdown-preview-section > :is(.el-p,.el-h1,.el-h2,.el-h3,.el-h4,.el-h5,.el-h6)",
      ) && !this.mounted().length
    );
  }
  private mounted() {
    if (!this.stale) return this.blocks;
    this.stale = false;
    this.blocks = [];
    const container = this.scroll.querySelector(".markdown-preview-section");
    if (container)
      for (const child of container.children) {
        const el = child as HTMLElement;
        const source = this.sections.get(el);
        if (!source || source.file !== this.view.file) continue;
        let position = this.positions.get(el);
        if (position?.source !== source) {
          const info = source.ctx.getSectionInfo(el);
          if (!info) continue;
          position = { source, line: info.lineStart };
          this.positions.set(el, position);
        }
        const heading = el.querySelector<HTMLElement>(
          ":scope > :is(h1,h2,h3,h4,h5,h6)",
        );
        this.blocks.push({ el, line: position.line, heading });
      }
    return this.blocks;
  }
  private target(line: number) {
    return this.mounted().find((b) => b.line === line && b.heading)?.heading;
  }
  // Undefined while the heading is not rendered.
  headingTop(line: number) {
    const h = this.target(line);
    return h?.getClientRects().length
      ? h.getBoundingClientRect().top
      : undefined;
  }
  private collapsed(line: number) {
    const h = this.target(line);
    return (
      !!h &&
      (h.parentElement?.classList.contains("is-collapsed") ||
        !!h.querySelector(".heading-collapse-indicator.is-collapsed"))
    );
  }
  ancestor(i: number, lines: number[], parent: number[]) {
    let result = i;
    for (let p = parent[i]; p >= 0; p = parent[p])
      if (this.collapsed(lines[p])) result = p;
    return result;
  }
  current(lines: number[], parent: number[], bottom: boolean, offset: number) {
    const blocks = this.mounted();
    const top = this.scroll.getBoundingClientRect().top;
    const baseline = top + offset;
    if (bottom) {
      for (let j = blocks.length - 1; j >= 0; j--) {
        const b = blocks[j];
        const node = b.heading ?? b.el;
        if (!node.getClientRects().length) continue;
        const index = preceding(lines, b.line);
        return this.ancestor(index, lines, parent);
      }
      return -1;
    }
    // Binary search only the materialized section wrappers, never extrapolate pixels.
    let lo = 0,
      hi = blocks.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      const b = blocks[mid];
      if ((b.heading ?? b.el).getBoundingClientRect().top <= baseline)
        lo = mid + 1;
      else hi = mid;
    }
    for (let j = lo - 1; j >= 0; j--) {
      const b = blocks[j];
      if (!(b.heading ?? b.el).getClientRects().length) continue;
      return this.ancestor(preceding(lines, b.line), lines, parent);
    }
    return -1;
  }
  cancel() {
    this.generation++;
    this.win.cancelAnimationFrame(this.frame);
  }
  go(
    i: number,
    lines: number[],
    parent: number[],
    offset: number,
    done: (actual: number) => void,
  ) {
    this.cancel();
    const token = this.generation;
    const start = this.win.performance.now();
    const preview = this.view.previewMode;
    let actual = this.ancestor(i, lines, parent);
    let corrected = false;
    let probe = parent[i];
    let nextProbe = 250;
    const tick = () => {
      if (token !== this.generation) return;
      const elapsed = this.win.performance.now() - start;
      if (elapsed >= 1000) {
        done(-1);
        new Notice(ui.missing);
        return;
      }
      const visibleParent = this.ancestor(actual, lines, parent);
      if (visibleParent !== actual) {
        actual = visibleParent;
        preview.applyScroll(lines[actual]);
      }
      const h = this.target(lines[actual]);
      if (h?.getClientRects().length) {
        const box = h.getBoundingClientRect();
        const viewport = this.scroll.getBoundingClientRect();
        if (!corrected) {
          corrected = true;
          this.scroll.scrollTop += box.top - viewport.top - offset;
        } else if (box.bottom > viewport.top && box.top < viewport.bottom) {
          done(actual);
          if (actual !== i) new Notice(ui.folded);
          return;
        }
      } else if (
        !corrected &&
        actual === i &&
        probe >= 0 &&
        elapsed >= nextProbe
      ) {
        // Probe an off-screen ancestor only to establish an actual fold.
        preview.applyScroll(lines[probe]);
        probe = parent[probe];
        nextProbe = elapsed + 110;
      }
      this.frame = this.win.requestAnimationFrame(tick);
    };
    preview.applyScroll(lines[actual]);
    this.frame = this.win.requestAnimationFrame(tick);
  }
}
