import { ui } from "./locale.ts";
import { Component, MarkdownView, type CachedMetadata } from "obsidian";
import { EditorView } from "@codemirror/view";
import { foldedRanges, unfoldEffect } from "@codemirror/language";
import { outline, type Heading } from "./headings.ts";
import { measure, preceding } from "./measure.ts";
import { Reading, parents, type Sections } from "./reading.ts";
import { baseline, type Preferences } from "./settings.ts";
import { needsEdge } from "./contrast.ts";

const lengths = [24, 20, 16, 13, 10, 8];
export class Toc extends Component {
  view: MarkdownView;
  cm: EditorView | null;
  reading?: Reading;
  parent: number[] = [];
  constructor(
    view: MarkdownView,
    cm: EditorView | null,
    readonly scroll: HTMLElement,
    readonly live: boolean,
    sections: Sections,
    private settings: Preferences,
  ) {
    super();
    this.view = view;
    this.cm = cm;
    if (!cm) this.reading = new Reading(view, scroll, sections);
  }
  get file() {
    return this.boundFile;
  }
  private boundFile?: MarkdownView["file"];
  // The text that the current headings came from.
  private source: unknown;
  private loading = true;
  win!: typeof window;
  root!: HTMLElement;
  rail!: HTMLElement;
  panel!: HTMLElement;
  private fullTitle!: HTMLElement;
  private tabStop?: HTMLElement;
  private bars: HTMLElement[] = [];
  headings: Heading[] = [];
  allHeadings: Heading[] = [];
  lines: number[] = [];
  rows: HTMLElement[] = [];
  active = -1;
  selected = -1;
  capacity = 1;
  width = 0;
  frame = 0;
  correction = 0;
  refresh = 0;
  timer = 0;
  inside = false;
  locked = false;
  dirty = false;
  private anchor?: { top: number; height: number };
  private settle = 0;
  private rememberPosition() {
    this.win.clearTimeout(this.settle);
    this.settle = this.win.setTimeout(() => {
      if (this.selected >= 0)
        this.anchor = {
          top: this.scroll.scrollTop,
          height: this.scroll.scrollHeight,
        };
    }, 250);
  }
  // Reading View target that is still being located.
  private pending = -1;
  inputAt = -Infinity;
  inputTop = 0;
  drag = false;
  previous?: HTMLElement;
  get body() {
    return (
      this.cm?.contentDOM ??
      this.scroll.querySelector<HTMLElement>(".markdown-preview-sizer")
    );
  }
  text() {
    return (
      this.cm?.state.doc.toString() ??
      this.view.previewMode.get().replace(/\r\n/g, "\n")
    );
  }
  get opened() {
    return this.root.hasClass("is-open");
  }
  get offset() {
    return baseline(this.settings, this.scroll.clientHeight);
  }
  configure(next: Preferences) {
    const last = this.settings;
    this.settings = next;
    this.clearTimer();
    this.inside = false;
    this.locked = false;
    this.close();
    if (last.depth !== next.depth) this.filterHeadings();
    if (last.pixels !== next.pixels) this.cancelJump();
    this.layout();
  }
  onload() {
    const { view, scroll } = this;
    this.boundFile = view.file;
    const doc = scroll.ownerDocument;
    this.win = doc.defaultView!;
    this.root = this.win.createDiv({ cls: "glance-toc" });
    this.rail = this.root.createDiv({
      cls: "glance-rail",
      attr: { "aria-hidden": "true" },
    });
    // Keep a navigation landmark name without an aria-label hover tooltip.
    const label = this.root.createSpan({ text: ui.toc });
    label.id = "glance-label-" + this.win.crypto.randomUUID();
    label.hidden = true;
    this.panel = this.root.createEl("nav", {
      cls: "glance-panel",
      attr: { "aria-labelledby": label.id },
    });
    this.panel.inert = true;
    this.panel.tabIndex = -1;
    this.fullTitle = this.root.createDiv({
      cls: "glance-full-title",
      attr: { "aria-hidden": "true" },
    });
    this.fullTitle.hidden = true;
    this.register(() => this.root.remove());
    // A pane can start before indexing. Only adopt a late cache for matching text.
    const initialFile = this.file;
    if (initialFile && !view.app.metadataCache.getFileCache(initialFile)) {
      let disposed = false;
      this.register(() => {
        disposed = true;
      });
      const ready = view.app.metadataCache.on("resolved", () => {
        const cache = view.app.metadataCache.getFileCache(initialFile);
        if (!cache) return;
        view.app.metadataCache.offref(ready);
        void view.app.vault
          .cachedRead(initialFile)
          .then((data) => {
            if (
              !disposed &&
              this.file === view.file &&
              data.replace(/\r\n/g, "\n") === this.text() &&
              cache === view.app.metadataCache.getFileCache(initialFile)
            )
              this.rebuild(cache);
          })
          .catch(() => {
            /* File removed while indexing. */
          });
      });
      this.registerEvent(ready);
    }
    let pending: { text: string; cache: CachedMetadata } | undefined;
    this.registerEvent(
      view.app.metadataCache.on("changed", (file, data, cache) => {
        if (file !== this.file || file !== view.file) return;
        const text = data.replace(/\r\n/g, "\n");
        pending = undefined;
        if (text !== this.text()) {
          if (this.reading) pending = { text, cache };
          return;
        }
        this.rebuild(cache);
      }),
    );
    this.registerDomEvent(
      scroll,
      "scroll",
      () => {
        if (
          (this.drag || this.win.performance.now() - this.inputAt < 350) &&
          scroll.scrollTop !== this.inputTop
        )
          this.cancelJump();
        else if (this.anchor) {
          const delta = scroll.scrollTop - this.anchor.top;
          const growth = scroll.scrollHeight - this.anchor.height;
          if (Math.abs(delta) > 2 && Math.abs(delta - growth) > 2)
            this.cancelJump();
          else if (growth) this.rememberPosition();
        }
        this.track();
      },
      { passive: true },
    );
    const input = () => {
      this.inputAt = this.win.performance.now();
      this.inputTop = scroll.scrollTop;
    };
    this.registerDomEvent(scroll, "wheel", input, { passive: true });
    this.registerDomEvent(view.containerEl, "keydown", (e) => {
      if (this.panel.contains(e.target as Node)) return;
      if (/^(PageUp|PageDown|Home|End|ArrowUp|ArrowDown| )$/.test(e.key))
        input();
    });
    this.registerDomEvent(
      doc,
      "pointerdown",
      (e) => {
        if (this.root.contains(e.target as Node)) return;
        this.drag = scroll.contains(e.target as Node);
        if (this.drag) input();
        this.inside = false;
        this.close();
      },
      true,
    );
    this.registerDomEvent(doc, "pointerup", () => {
      this.drag = false;
    });
    this.registerDomEvent(doc, "pointercancel", () => {
      this.drag = false;
    });
    this.registerDomEvent(this.win, "blur", () => {
      this.drag = false;
      this.inside = false;
      this.locked = false;
      if (!this.panel.contains(doc.activeElement)) this.close();
    });
    this.registerDomEvent(
      doc,
      "pointermove",
      (e) => {
        if (!this.headings.length) return;
        if (
          e.buttons ||
          this.drag ||
          e.pointerType === "touch" ||
          !view.contentEl.contains(e.target as Node)
        ) {
          this.hover(false);
          return;
        }
        if (this.root.contains(e.target as Node)) {
          this.hover(true);
          return;
        }
        if (!this.width) {
          this.hover(false);
          return;
        }
        const r = this.rail.getBoundingClientRect();
        const over =
          e.clientX >= r.left &&
          e.clientX < r.right &&
          e.clientY >= r.top &&
          e.clientY <= r.bottom;
        this.hover(over);
      },
      { passive: true },
    );
    this.registerDomEvent(doc, "pointerout", (e) => {
      if (!e.relatedTarget) this.hover(false);
    });
    this.registerDomEvent(this.panel, "pointerover", (e) => {
      const row = e.target as HTMLElement;
      if (row.parentElement !== this.panel) return;
      if (row.scrollWidth > row.clientWidth && !row.matches(":focus"))
        row.title = row.textContent ?? "";
      else row.removeAttribute("title");
    });
    this.registerDomEvent(this.panel, "focusin", (e) => {
      this.clearTimer();
      const row = e.target as HTMLElement;
      if (row.parentElement === this.panel) {
        this.setTabStop(row);
        this.showTitle(row);
      }
    });
    this.registerDomEvent(this.panel, "focusout", () => {
      this.fullTitle.hidden = true;
      if (!this.inside) this.scheduleClose();
    });
    this.registerDomEvent(this.panel, "keydown", (e) => {
      const i = this.rows.indexOf(doc.activeElement as HTMLElement);
      if (e.key === "Escape") {
        this.close();
        this.previous?.focus({ preventScroll: true });
      } else if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "Home" ||
        e.key === "End"
      ) {
        const last = this.rows.length - 1;
        const next =
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : Math.max(0, Math.min(last, i + (e.key === "ArrowUp" ? -1 : 1)));
        this.rows[next]?.focus();
      } else if (e.key === "Enter" && i >= 0) {
        if (!e.repeat) this.jump(i);
      } else if (
        (e.key === "PageUp" || e.key === "PageDown") &&
        !this.fullTitle.hidden &&
        this.fullTitle.scrollHeight > this.fullTitle.clientHeight
      ) {
        this.fullTitle.scrollTop +=
          (e.key === "PageDown" ? 1 : -1) * this.fullTitle.clientHeight;
      } else return;
      e.preventDefault();
      e.stopPropagation();
    });
    let bodyWidth = -1;
    const resize = new this.win.ResizeObserver((entries) => {
      let changed = false;
      for (const entry of entries) {
        if (entry.target === scroll) changed = true;
        else if (entry.contentRect.width !== bodyWidth) {
          bodyWidth = entry.contentRect.width;
          changed = true;
        }
      }
      if (changed) this.layout();
    });
    resize.observe(scroll);
    let observed = this.body;
    if (observed) resize.observe(observed, { box: "content-box" });
    if (this.reading) {
      const observer = new this.win.MutationObserver(() => {
        if (pending && pending.text === this.text()) {
          this.loading = false;
          this.rebuild(pending.cache);
          pending = undefined;
        } else this.syncContent();
        const body = this.body;
        if (body !== observed) {
          if (observed) resize.unobserve(observed);
          if (body) resize.observe(body, { box: "content-box" });
          observed = body;
          this.layout();
        }
        this.reading?.invalidate();
        this.track();
      });
      observer.observe(scroll, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class"],
      });
      this.register(() => observer.disconnect());
      this.registerDomEvent(scroll, "load", () => this.track(), true);
      this.register(() => this.reading?.cancel());
      if (this.reading.needsMapping()) view.previewMode.rerender(true);
    }
    this.register(() => resize.disconnect());
    this.register(() => {
      this.clearTimer();
      this.win.clearTimeout(this.settle);
      this.win.clearTimeout(this.refresh);
      this.win.cancelAnimationFrame(this.frame);
      this.win.cancelAnimationFrame(this.correction);
    });
    this.rebuild(view.file && view.app.metadataCache.getFileCache(view.file));
  }
  private setTabStop(row: HTMLElement) {
    if (this.tabStop) this.tabStop.tabIndex = -1;
    row.tabIndex = 0;
    this.tabStop = row;
  }
  private showTitle(row: HTMLElement) {
    const tip = this.fullTitle;
    tip.hidden = true;
    if (!this.opened || row.scrollWidth <= row.clientWidth) return;
    tip.textContent = row.textContent;
    const above = this.panel.offsetTop;
    const below = this.root.clientHeight - above - this.panel.offsetHeight;
    const useTop = above > below;
    tip.setCssProps({
      "--title-top": useTop
        ? "auto"
        : above + this.panel.offsetHeight + 6 + "px",
      "--title-bottom": useTop
        ? this.root.clientHeight - above + 6 + "px"
        : "auto",
      "--title-max": Math.max(0, Math.max(above, below) - 10) + "px",
    });
    tip.hidden = false;
    tip.scrollTop = 0;
  }
  edited() {
    this.dirty = true;
    this.cancelJump();
    this.win.clearTimeout(this.refresh);
    this.refresh = this.win.setTimeout(() => this.rebuild(), 150);
  }
  private get content() {
    return this.cm?.state.doc ?? this.view.previewMode.get();
  }
  // While a file loads, the view is empty or still holds the previous note.
  // The first new text is that file, so its cache applies. Later changes can
  // be ahead of the cache.
  syncContent() {
    const { content, view } = this;
    if (this.dirty || !content.length || content === this.source) return;
    const cache =
      this.loading && view.file
        ? view.app.metadataCache.getFileCache(view.file)
        : null;
    this.loading = false;
    this.rebuild(cache);
  }
  rebuild(cache?: CachedMetadata | null) {
    if (this.file !== this.view.file) return;
    this.win.clearTimeout(this.refresh);
    this.dirty = false;
    this.reading?.resetPositions();
    this.source = this.content;
    this.allHeadings = outline(this.text(), cache);
    this.filterHeadings();
  }
  private filterHeadings() {
    const next = this.allHeadings.filter((h) => h.level <= this.settings.depth);
    if (JSON.stringify(next) === JSON.stringify(this.headings)) {
      this.track();
      return;
    }
    this.cancelJump();
    this.close();
    this.active = -1;
    this.headings = next;
    this.parent = parents(next);
    this.lines = next.map((h) => h.line);
    this.panel.empty();
    this.tabStop = undefined;
    this.rows = next.map(({ level, label }, i) => {
      const row = this.panel.createEl("button", {
        cls: "glance-row",
        text: label,
        type: "button",
        attr: { "data-label": label },
      });
      row.style.setProperty("--indent", 12 * (level - 1) + "px");
      row.tabIndex = -1;
      row.onclick = () => this.jump(i);
      return row;
    });
    if (!next.length) {
      this.root.remove();
      this.inside = false;
      this.locked = false;
      this.bars = [];
      this.rail.empty();
      return;
    }
    if (!this.root.isConnected) this.view.contentEl.appendChild(this.root);
    this.layout();
  }
  layout() {
    if (!this.root.isConnected) return;
    const { scroll, root } = this;
    const box = scroll.getBoundingClientRect();
    const frame = this.view.contentEl.getBoundingClientRect();
    const body = this.body;
    const left = this.settings.side === "left";
    const metrics = body?.clientWidth
      ? measure(scroll, body, left)
      : { hit: 0, gap: 0, fixed: 0, inner: undefined };
    const { hit, gap, fixed } = metrics;
    const inner = metrics.inner ?? box.left + scroll.clientLeft;
    const height = scroll.clientHeight;
    this.width = Number.isFinite(hit) ? hit : 0;
    this.capacity = Math.max(1, Math.floor((height * 0.7) / 8));
    const right =
      frame.right -
      box.left -
      scroll.clientLeft -
      scroll.clientWidth +
      (fixed > 0 ? 0 : 12);
    // Center in tight margins, but stay near the pane edge in wide ones.
    const offset = this.width ? Math.min(16, (gap - hit) / 2) : 0;
    root.toggleClass("is-left", left);
    root.toggleClass(
      "glance-low-contrast",
      !this.settings.themeAccent &&
        needsEdge(
          this.settings.color,
          // The panel can be translucent. This label shares its opaque color.
          this.win.getComputedStyle(this.fullTitle).backgroundColor,
        ),
    );
    root.toggleClass("is-translucent", this.settings.opacity < 100);
    root.setCssProps({
      "--glance-font": this.settings.themeFont
        ? "var(--font-ui-small)"
        : this.settings.fontSize + "px",
      "--glance-spacing": this.settings.spacing + "px",
      "--glance-opacity": this.settings.opacity + "%",
      "--glance-accent": this.settings.themeAccent
        ? "var(--interactive-accent)"
        : this.settings.color,
      left: left ? inner - frame.left + offset + "px" : "auto",
      right: left ? "auto" : right + offset + "px",
      top: box.top - frame.top + "px",
      height: height + "px",
      width: this.width + "px",
      "--panel-max":
        Math.max(
          0,
          scroll.clientWidth -
            offset -
            16 -
            (fixed > 0 ? 0 : 12) -
            (inner - box.left - scroll.clientLeft),
        ) + "px",
    });
    root.toggleClass("is-narrow", !this.width);
    if (!this.width && !this.opened) this.hover(false);
    if (this.tabStop?.matches(":focus")) this.showTitle(this.tabStop);
    this.paint();
    this.track();
  }
  track() {
    if (this.frame) return;
    this.frame = this.win.requestAnimationFrame(() => {
      this.frame = 0;
      this.updatePosition();
    });
  }
  updatePosition() {
    if (!this.root.isConnected || this.dirty) return;
    const { cm, scroll } = this;
    const max = scroll.scrollHeight - scroll.clientHeight;
    const bottom = max > 0 && max - scroll.scrollTop <= 2;
    let index = this.selected;
    if (index >= 0 && this.reading) {
      index = this.selected = this.reading.ancestor(
        index,
        this.lines,
        this.parent,
      );
    }
    if (index < 0 && this.reading)
      index = this.reading.current(
        this.lines,
        this.parent,
        bottom,
        this.offset,
      );
    else if (index < 0 && cm) {
      const y =
        scroll.getBoundingClientRect().top + this.offset - cm.documentTop;
      const line =
        y < 0
          ? -1
          : cm.state.doc.lineAt(cm.lineBlockAtHeight(y).from).number - 1;
      index = bottom ? this.lines.length - 1 : preceding(this.lines, line);
    }
    if (index === this.active) return;
    this.rows[this.active]?.removeAttribute("aria-current");
    this.active = index;
    this.rows[index]?.setAttribute("aria-current", "location");
    this.paint();
  }
  paint() {
    const { active, headings, capacity, rail, width } = this;
    const start = Math.max(
      0,
      Math.min(headings.length - capacity, active - Math.floor(capacity / 2)),
    );
    const end = width ? Math.min(headings.length, start + capacity) : start;
    while (this.bars.length > end - start) this.bars.pop()?.remove();
    for (let i = start; i < end; i++) {
      const bar = (this.bars[i - start] ??= rail.createDiv({
        cls: "glance-bar",
      }));
      const size = (lengths[headings[i].level - 1] * width) / 32 + "px";
      if (bar.style.width !== size) bar.style.width = size;
      bar.toggleClass("is-current", i === active);
      bar.toggleClass(
        "is-faded",
        i !== active &&
          ((i === start && start > 0) ||
            (i === end - 1 && end < headings.length)),
      );
    }
  }
  clearTimer() {
    this.win.clearTimeout(this.timer);
  }
  hover(inside: boolean) {
    if (inside === this.inside) return;
    this.inside = inside;
    this.clearTimer();
    if (!inside) {
      this.locked = false;
      this.scheduleClose();
    } else if (!this.locked && !this.opened)
      this.timer = this.win.setTimeout(
        () => this.open(false),
        this.settings.openDelay,
      );
  }
  scheduleClose() {
    this.clearTimer();
    if (this.opened)
      this.timer = this.win.setTimeout(() => {
        if (!this.inside && !this.panel.matches(":focus-within")) this.close();
      }, this.settings.closeDelay);
  }
  open(keyboard: boolean) {
    this.clearTimer();
    if (this.dirty) this.rebuild();
    if (!this.rows.length) return false;
    if (!this.panel.matches(":focus-within"))
      this.previous = keyboard
        ? (this.root.ownerDocument.activeElement as HTMLElement)
        : undefined;
    this.root.addClass("is-open");
    this.panel.inert = false;
    const row = this.rows[Math.max(0, this.active)];
    this.setTabStop(row);
    this.panel.scrollTop =
      row.offsetTop - (this.panel.clientHeight - row.offsetHeight) / 2;
    if (keyboard) row.focus({ preventScroll: true });
    return true;
  }
  close() {
    this.root.removeClass("is-open");
    this.fullTitle.hidden = true;
    this.panel.inert = true;
    this.clearTimer();
  }
  // Skip headings inside folded sections so stepping keeps them folded.
  private folded(i: number) {
    const { cm, reading } = this;
    if (reading) return reading.ancestor(i, this.lines, this.parent) !== i;
    if (!cm || this.lines[i] >= cm.state.doc.lines) return false;
    const pos = cm.state.doc.line(this.lines[i] + 1).from;
    let hidden = false;
    foldedRanges(cm.state).between(pos, pos, (from, to) => {
      if (from < pos && pos <= to) hidden = true;
    });
    return hidden;
  }
  private scrolledPast(i: number) {
    const { cm, scroll } = this;
    const line = this.lines[i];
    const top = cm
      ? cm.documentTop + cm.lineBlockAt(cm.state.doc.line(line + 1).from).top
      : this.reading?.headingTop(line);
    // An unrendered current heading is far above the viewport.
    return (
      top === undefined ||
      top < scroll.getBoundingClientRect().top + this.offset - 2
    );
  }
  step(direction: 1 | -1) {
    if (this.dirty) this.rebuild();
    if (!this.headings.length) return false;
    this.updatePosition();
    const chosen = this.pending >= 0 ? this.pending : this.selected;
    const from = chosen >= 0 ? chosen : this.active;
    // Like a media player, going back first returns to the current heading.
    let i =
      direction < 0 && chosen < 0 && from >= 0 && this.scrolledPast(from)
        ? from
        : from + direction;
    while (this.headings[i] && this.folded(i)) i += direction;
    if (this.headings[i]) this.jump(i);
    return true;
  }
  cancelJump() {
    this.pending = -1;
    this.anchor = undefined;
    this.win.clearTimeout(this.settle);
    this.reading?.cancel();
    this.selected = -1;
    this.win.cancelAnimationFrame(this.correction);
  }
  jump(i: number) {
    if (!this.root.isConnected || !this.headings[i]) return;
    if (this.dirty || this.file !== this.view.file) {
      this.rebuild();
      return;
    }
    const { cm, scroll } = this;
    this.cancelJump();
    this.locked = this.inside;
    this.close();
    this.inputAt = -Infinity;
    if (!cm) {
      this.pending = i;
      this.reading?.go(i, this.lines, this.parent, this.offset, (actual) => {
        this.pending = -1;
        this.selected = actual;
        if (actual >= 0) this.rememberPosition();
        this.track();
      });
      return;
    }
    const lineNo = this.lines[i] + 1;
    if (lineNo < 1 || lineNo > cm.state.doc.lines) {
      this.rebuild();
      return;
    }
    this.selected = i;
    const pos = cm.state.doc.line(lineNo).from;
    const effects = [
      EditorView.scrollIntoView(pos, { y: "start", yMargin: this.offset }),
    ];
    foldedRanges(cm.state).between(pos, pos, (from, to) => {
      if (from < pos && pos <= to) effects.push(unfoldEffect.of({ from, to }));
    });
    cm.dispatch({ selection: { anchor: pos }, effects });
    cm.focus();
    this.correction = this.win.requestAnimationFrame(() => {
      scroll.scrollTop +=
        cm.documentTop +
        cm.lineBlockAt(pos).top -
        scroll.getBoundingClientRect().top -
        this.offset;
      this.rememberPosition();
      this.track();
    });
  }
}
