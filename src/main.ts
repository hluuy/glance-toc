import { MarkdownView, Plugin, Notice, editorLivePreviewField } from "obsidian";
import { EditorView } from "@codemirror/view";
import { Toc } from "./toc.ts";

export default class Glance extends Plugin {
  current?: Toc;
  onload() {
    const w = this.app.workspace;
    let disposed = false;
    this.register(() => {
      disposed = true;
      this.current = undefined;
    });
    const sync = () => {
      if (disposed) return;
      const v = w.getActiveViewOfType(MarkdownView);
      const root = v?.contentEl.querySelector<HTMLElement>(
        ".markdown-source-view .cm-content",
      );
      const cm = root && EditorView.findFromDOM(root);
      const enabled =
        v?.file &&
        v.getMode() === "source" &&
        cm?.state.field(editorLivePreviewField, false) &&
        w.getLeavesOfType("markdown").includes(v.leaf);
      if (
        this.current &&
        (!enabled ||
          this.current.cm !== cm ||
          this.current.file !== v?.file ||
          this.current.win !== root?.win)
      ) {
        this.removeChild(this.current);
        this.current = undefined;
      }
      if (enabled && v && cm && !this.current)
        this.current = this.addChild(new Toc(v, cm));
      this.current?.layout();
    };
    this.registerEditorExtension(
      EditorView.updateListener.of((u) => {
        if (u.docChanged && u.view === this.current?.cm) this.current.edited();
        if (
          u.startState.field(editorLivePreviewField, false) !==
          u.state.field(editorLivePreviewField, false)
        )
          queueMicrotask(sync);
      }),
    );
    this.registerEvent(w.on("active-leaf-change", sync));
    this.registerEvent(w.on("layout-change", sync));
    this.registerEvent(w.on("file-open", sync));
    this.registerEvent(w.on("css-change", sync));
    w.onLayoutReady(sync);
    this.addCommand({
      id: "open",
      name: "현재 창의 목차 열기",
      checkCallback: (checking) => {
        if (!this.current) return false;
        if (!checking && !this.current.open(true))
          new Notice("이 노트에 제목이 없습니다");
        return true;
      },
    });
  }
}
