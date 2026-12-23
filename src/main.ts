import { Plugin, MarkdownView, Notice } from "obsidian";
import { measure } from "./measure.ts";
export default class Probe extends Plugin {
  onload() {
    this.addCommand({
      id: "measure-margin",
      name: "Measure right margin",
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (!view) return false;
        if (checking) return true;
        const reading = view.getMode() === "preview";
        const scroll = view.contentEl.querySelector<HTMLElement>(
          reading ? ".markdown-preview-view" : ".cm-scroller",
        );
        const body = scroll?.querySelector<HTMLElement>(
          reading ? ".markdown-preview-sizer" : ".cm-content",
        );
        if (!scroll || !body || !body.clientWidth)
          new Notice("본문 경계를 확인할 수 없습니다");
        else {
          const { gap, hit, h1 } = measure(scroll, body);
          const text = view.containerEl.ownerDocument.createDocumentFragment();
          text.createEl("span", {
            cls: "glance-spike",
            text: `여백 ${gap.toFixed(2)}px · 호버 ${hit.toFixed(2)}px · H1 ${h1.toFixed(2)}px`,
          });
          new Notice(text);
        }
        return true;
      },
    });
  }
}
