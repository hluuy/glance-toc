import Glance from "./main.ts";
import { MarkdownView } from "obsidian";
export default class Acceptance extends Glance {
  onload() {
    super.onload();
    const { workspace: w, vault } = this.app;
    w.onLayoutReady(async () => {
      if (
        vault.getName() !== "GlanceLab" ||
        !vault.getAbstractFileByPath("GlanceLabFixture.md")
      )
        return;
      const report: Record<string, unknown> = {};
      const check = (name: string, ok: boolean) => {
        report[name] = ok;
        if (!ok) throw Error(name);
      };
      try {
        const leaf = w.getLeaf(false);
        await leaf.setViewState({
          type: "markdown",
          active: true,
          state: { file: "Probe.md", mode: "source", source: false },
        });
        const view = leaf.view as MarkdownView;
        const win = view.contentEl.ownerDocument.defaultView!;
        const wait = (ms: number) =>
          new Promise<void>((resolve) => win.setTimeout(resolve, ms));
        await wait(850);
        const toc = this.current!;
        check("mounted", !!toc && toc.root.isConnected);
        const { cm, scroll, rail, root } = toc;
        const rows = () =>
          Array.from(root.querySelectorAll<HTMLElement>(".glance-row"));
        const labels = () => rows().map((r) => r.textContent);
        report.labels = labels();
        report.width = toc.width;
        check("headings", rows().length === 10 && toc.width > 0);
        const r = rail.getBoundingClientRect();
        report.rect = [
          r.left,
          r.right,
          r.top,
          r.bottom,
          scroll.getBoundingClientRect().right,
        ];
        check(
          "rail in editor",
          r.width >= 31 &&
            r.right <= scroll.getBoundingClientRect().right &&
            r.height >= 40,
        );
        const move = (inside: boolean) =>
          scroll.dispatchEvent(
            new win.PointerEvent("pointermove", {
              bubbles: true,
              clientX: inside ? r.right - 5 : 10,
              clientY: r.top + 10,
            }),
          );
        const original = cm.contentDOM.clientWidth;
        move(true);
        await wait(45);
        move(false);
        await wait(130);
        check("T01 short", !toc.opened);
        move(true);
        await wait(160);
        check(
          "T01 open",
          toc.opened &&
            original === cm.contentDOM.clientWidth &&
            cm.state.selection.main.head === 0,
        );
        move(false);
        await wait(150);
        move(true);
        await wait(110);
        check("T02 return", toc.opened);
        move(false);
        await wait(260);
        check("T02 closed", !toc.opened);
        check("T03 intro", toc.active === -1);
        scroll.scrollTop = scroll.scrollHeight * 0.36;
        await wait(400);
        report.mid = toc.active;
        check(
          "T03 middle",
          toc.active === 0 && cm.state.selection.main.head === 0,
        );
        for (let i = 0; i < 5; i++) {
          scroll.scrollTop = scroll.scrollHeight;
          await wait(180);
          if (scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop <= 2)
            break;
        }
        report.end = [
          toc.active,
          scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop,
          cm.state.selection.main.head,
        ];
        check(
          "T03 end",
          toc.active === 9 && cm.state.selection.main.head === 0,
        );
        move(true);
        await wait(300);
        rows()[2].click();
        await wait(450);
        report.y =
          cm.documentTop +
          cm.lineBlockAt(cm.state.selection.main.head).top -
          scroll.getBoundingClientRect().top;
        check(
          "T04 duplicate",
          view.editor.getCursor().line === 608 &&
            !toc.opened &&
            toc.active === 2 &&
            Math.abs(Number(report.y) - 24) < 2,
        );
        move(true);
        await wait(150);
        check("T04 suppression", !toc.opened);
        move(false);
        move(true);
        await wait(300);
        rows()[9].click();
        await wait(400);
        check(
          "T04 last",
          view.editor.getCursor().line === 960 &&
            toc.active === 9 &&
            !toc.opened,
        );
        const edit = async (text: string) => {
          view.editor.setValue(text);
          await wait(550);
          report["edit " + text.length] = labels();
        };
        await edit("# 하나\n## 둘\n```\n# 가짜\n```");
        check("T05 add", labels().join() === "하나,둘");
        await edit("# 하나\n## 수정");
        check("T05 rename", labels().join() === "하나,수정");
        await edit("# 하나");
        check("T05 delete", labels().join() === "하나");
        await edit("문단");
        check("T05 empty", !root.isConnected);
        await edit("# 복귀");
        check("restored", root.isConnected && labels().join() === "복귀");
        for (const mode of ["preview", "source"]) {
          await leaf.setViewState({
            type: "markdown",
            active: true,
            state: { file: "Probe.md", mode, source: false },
          });
          await wait(500);
          check(
            "mode " + mode,
            view.contentEl.querySelectorAll(".glance-toc").length ===
              (mode === "preview" ? 0 : 1),
          );
        }
      } catch (e) {
        report.error = String(e);
      }
      await vault.adapter.write("result.json", JSON.stringify(report, null, 2));
    });
  }
}
