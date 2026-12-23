import { MarkdownView, Plugin, Notice, editorLivePreviewField } from "obsidian";
import { EditorView } from "@codemirror/view";
import { Toc } from "./toc.ts";
import type { Sections } from "./reading.ts";

export default class Glance extends Plugin {
  panes = new Map<MarkdownView, Toc>();
  get current() {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    return view ? this.panes.get(view) : undefined;
  }
  onload() {
    const w = this.app.workspace;
    const sections: Sections = new WeakMap();
    this.registerMarkdownPostProcessor((el, ctx) => {
      const info = ctx.getSectionInfo(el);
      if (info)
        sections.set(el, { path: ctx.sourcePath, line: info.lineStart });
    });
    let disposed = false;
    let scheduled = false;
    const schedule = () => {
      if (scheduled || disposed) return;
      scheduled = true;
      queueMicrotask(() => {
        scheduled = false;
        if (!disposed) sync();
      });
    };
    const drop = (v: MarkdownView) => {
      const toc = this.panes.get(v);
      if (toc) {
        this.panes.delete(v);
        this.removeChild(toc);
      }
    };
    const sync = () => {
      if (disposed) return;
      const visible = new Set<MarkdownView>();
      for (const leaf of w.getLeavesOfType("markdown")) {
        const v = leaf.view;
        if (
          !(v instanceof MarkdownView) ||
          !v.file ||
          !v.contentEl.isShown() ||
          v.contentEl.closest(".popover,.canvas-node,.markdown-embed")
        )
          continue;
        const reading = v.getMode() === "preview";
        const root = v.contentEl.querySelector<HTMLElement>(
          reading
            ? ".markdown-reading-view .markdown-preview-view"
            : ".markdown-source-view .cm-content",
        );
        if (!root) continue;
        const cm = reading ? null : EditorView.findFromDOM(root);
        if (!reading && !cm) continue;
        const scroll = cm?.scrollDOM ?? root;
        const live = !!cm?.state.field(editorLivePreviewField, false);
        visible.add(v);
        const old = this.panes.get(v);
        if (
          old &&
          (old.file !== v.file ||
            old.scroll !== scroll ||
            old.win !== root.win ||
            old.live !== live ||
            old.cm !== cm)
        )
          drop(v);
        if (!this.panes.has(v)) {
          const toc = new Toc(v, cm, scroll, live, sections);
          this.panes.set(v, toc);
          this.addChild(toc);
          toc.register(v.containerEl.onWindowMigrated(schedule));
        } else this.panes.get(v)?.layout();
      }
      for (const v of this.panes.keys()) if (!visible.has(v)) drop(v);
    };
    this.register(() => {
      disposed = true;
      this.panes.clear();
    });
    this.registerEditorExtension(
      EditorView.updateListener.of((u) => {
        if (u.docChanged)
          for (const toc of this.panes.values())
            if (u.view === toc.cm) toc.edited();
        if (
          u.startState.field(editorLivePreviewField, false) !==
          u.state.field(editorLivePreviewField, false)
        )
          schedule();
      }),
    );
    this.registerEvent(w.on("active-leaf-change", schedule));
    this.registerEvent(w.on("layout-change", schedule));
    this.registerEvent(w.on("file-open", schedule));
    this.registerEvent(w.on("css-change", schedule));
    w.onLayoutReady(schedule);
    this.addCommand({
      id: "open",
      name: "현재 창의 목차 열기",
      checkCallback: (checking) => {
        const current = this.current;
        if (!current) return false;
        if (!checking && !current.open(true))
          new Notice("이 노트에 제목이 없습니다");
        return true;
      },
    });
  }
}
