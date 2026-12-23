import {
  apiVersion,
  MarkdownView,
  Notice,
  Plugin,
  TFile,
  WorkspaceLeaf,
} from "obsidian";
import { EditorView } from "@codemirror/view";
import { measure, preceding } from "./measure.ts";

export default class Lab extends Plugin {
  sections = new WeakMap<HTMLElement, number>();
  result: Record<string, unknown> = { version: apiVersion };
  onload() {
    const { workspace, vault } = this.app;
    if (vault.getName() !== "GlanceLab") return;
    this.registerMarkdownPostProcessor((el, ctx) => {
      if (ctx.sourcePath !== "Probe.md") return;
      const info = ctx.getSectionInfo(el);
      if (info) this.sections.set(el, info.lineStart);
    });
    workspace.onLayoutReady(async () => {
      if (!vault.getAbstractFileByPath("GlanceLabFixture.md")) return;
      try {
        await this.run();
      } catch (e) {
        this.result.error = String(e);
      }
      await vault.adapter.write(
        "result.json",
        JSON.stringify(this.result, null, 2),
      );
    });
  }
  async run() {
    const { workspace: w, vault, metadataCache } = this.app;
    const leaf = w.getLeaf(false);
    const wait = (ms: number) =>
      new Promise<void>((resolve) =>
        leaf.view.containerEl.win.setTimeout(resolve, ms),
      );
    const file = vault.getAbstractFileByPath("Probe.md");
    if (!(file instanceof TFile)) throw Error("Fixture missing");
    async function open(l: WorkspaceLeaf, mode: string, source = false) {
      await l.setViewState({
        type: "markdown",
        active: true,
        state: { file: "Probe.md", mode, source },
      });
      await wait(400);
      if (!(l.view instanceof MarkdownView)) throw Error("No markdown view");
      return l.view;
    }
    const v = await open(leaf, "preview");
    const lines = metadataCache
      .getFileCache(file)!
      .headings!.map((h) => h.position.start.line);
    this.result.lines = lines;
    const sc = v.contentEl.querySelector<HTMLElement>(
      ".markdown-preview-view",
    )!;
    const read = () =>
      Array.from(
        sc.querySelectorAll<HTMLElement>(".markdown-preview-section > div"),
      ).flatMap((el) => {
        const line = this.sections.get(el);
        if (line === undefined || !el.getClientRects().length) return [];
        const h = el.querySelector<HTMLElement>("h1,h2,h3,h4,h5,h6");
        const box = (h ?? el).getBoundingClientRect();
        return [
          {
            line,
            h,
            y: box.top - sc.getBoundingClientRect().top,
            bottom: box.bottom - sc.getBoundingClientRect().top,
          },
        ];
      });
    const sample = () => {
      const rows = read();
      const at = rows.findLast((r) => r.y <= 24);
      return {
        scroll: v.previewMode.getScroll(),
        mounted: rows.length,
        headings: rows.filter((r) => r.h).map((r) => [r.line, r.y]),
        at: at?.line,
        index: at ? preceding(lines, at.line) : null,
      };
    };
    this.result.initial = sample();
    const go = async (line: number) => {
      const start = sc.win.performance.now();
      v.previewMode.applyScroll(line);
      let adjustments = 0;
      while (sc.win.performance.now() - start < 1000) {
        await wait(Math.min(30, 1000 - (sc.win.performance.now() - start)));
        if (sc.win.performance.now() - start >= 1000) break;
        const target = read().find((r) => r.line === line && r.h);
        if (!target) continue;
        if (!adjustments) {
          sc.scrollTop += target.y - 24;
          adjustments++;
          continue;
        }
        if (target.bottom > 0 && target.y < sc.clientHeight)
          return {
            status: "visible",
            adjustments,
            y: target.y,
            ms: Math.round(sc.win.performance.now() - start),
          };
      }
      return {
        status: "timeout",
        adjustments,
        ms: Math.round(sc.win.performance.now() - start),
      };
    };
    this.result.duplicate = await go(lines[2]);
    await wait(300);
    this.result.after = sample();
    const img = sc.querySelector("img");
    if (img) {
      const src = img.src;
      img.removeAttribute("src");
      await wait(180);
      const before = sample();
      img.src = src;
      await img.decode();
      await wait(250);
      this.result.image = { before, after: sample(), height: img.height };
    }
    v.previewMode.applyScroll(lines[0] + 250);
    await wait(350);
    this.result.long = sample();
    this.result.parent = await go(lines[3]);
    await wait(250);
    const parent = read().find((r) => r.line === lines[3])?.h;
    this.result.foldControl = !!parent?.querySelector(
      ".heading-collapse-indicator",
    );
    parent?.querySelector<HTMLElement>(".heading-collapse-indicator")?.click();
    await wait(400);
    this.result.folded = sample();
    const control = parent?.querySelector(".heading-collapse-indicator");
    this.result.foldClasses = [
      parent?.className,
      parent?.parentElement?.className,
      control?.className,
    ];
    const collapsed =
      control?.classList.contains("is-collapsed") ||
      parent?.closest(".is-collapsed");
    if (collapsed) {
      const jump = await go(lines[3]);
      this.result.child = {
        ...jump,
        status: jump.status === "visible" ? "ancestor" : "timeout",
        selected: lines[3],
      };
    } else this.result.child = await go(lines[4]);
    this.result.afterChild = sample();
    if ((this.result.child as { status: string }).status === "ancestor")
      new Notice("접힌 영역의 상위 제목으로 이동했습니다");
    const failure = await go(lines[0] + 50);
    this.result.failure = { ...failure, recheck: sample() };
    if (failure.status === "timeout")
      new Notice("제목 위치를 확인할 수 없습니다");
    this.result.readMargin = measure(
      sc,
      sc.querySelector(".markdown-preview-sizer")!,
    );
    const editor = (view: MarkdownView) => {
      const root = view.contentEl.querySelector<HTMLElement>(".cm-content");
      const cm = root && EditorView.findFromDOM(root);
      if (!cm) throw Error("CodeMirror view missing");
      return cm;
    };
    for (const source of [false, true]) {
      const view = await open(leaf, "source", source);
      const cm = editor(view);
      view.editor.setCursor({ line: 0, ch: 0 });
      await wait(200);
      const samples = [];
      for (const y of [25, 24, 23]) {
        for (let i = 0; i < 3; i++) {
          const block = cm.lineBlockAt(cm.state.doc.line(lines[2] + 1).from);
          cm.scrollDOM.scrollTop +=
            cm.documentTop +
            block.top -
            cm.scrollDOM.getBoundingClientRect().top -
            y;
          await wait(120);
        }
        const base = cm.scrollDOM.getBoundingClientRect().top - cm.documentTop;
        const line =
          cm.state.doc.lineAt(cm.lineBlockAtHeight(base + 24).from).number - 1;
        samples.push({
          y: cm.lineBlockAt(cm.state.doc.line(lines[2] + 1).from).top - base,
          line,
          index: preceding(lines, line),
          cursor: view.editor.getCursor().line,
        });
      }
      const margin = measure(cm.scrollDOM, cm.contentDOM);
      cm.scrollDOM.scrollTop = cm.scrollDOM.scrollHeight;
      await wait(350);
      this.result[source ? "source" : "live"] = {
        samples,
        margin,
        endMargin: measure(cm.scrollDOM, cm.contentDOM),
        source: view.getState().source,
      };
    }
    const split = w.getLeaf("split", "vertical");
    const second = await open(split, "source");
    const first = editor(leaf.view as MarkdownView);
    const other = editor(second);
    const positions = () => [
      first.scrollDOM.scrollTop,
      other.scrollDOM.scrollTop,
    ];
    const before = positions();
    other.scrollDOM.scrollTop += 400;
    await wait(250);
    this.result.split = {
      before,
      after: positions(),
      margin: measure(other.scrollDOM, other.contentDOM),
    };
    const oldWindow = other.scrollDOM.win;
    let migrations = 0;
    const stop = second.containerEl.onWindowMigrated(() => migrations++);
    try {
      w.moveLeafToPopout(split);
      await wait(850);
      const cm = editor(split.view as MarkdownView);
      const before = positions();
      cm.scrollDOM.scrollTop += 200;
      await wait(200);
      this.result.pop = {
        distinct: cm.scrollDOM.win !== oldWindow,
        migrations,
        before,
        after: positions(),
        owner: cm.scrollDOM.ownerDocument.defaultView === cm.scrollDOM.win,
        margin: measure(cm.scrollDOM, cm.contentDOM),
      };
    } finally {
      stop();
      split.detach();
    }
  }
}
