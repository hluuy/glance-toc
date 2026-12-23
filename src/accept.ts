import Glance from "./main.ts";
import { MarkdownView } from "obsidian";
import { performanceRun } from "./performance.ts";
import { checkSettings } from "./check-settings.ts";
export default class Acceptance extends Glance {
  async onload() {
    await super.onload();
    const { workspace: w, vault } = this.app;
    w.onLayoutReady(async () => {
      if (
        vault.getName() !== "GlanceLab" ||
        !vault.getAbstractFileByPath("GlanceLabFixture.md")
      )
        return;
      const report: Record<string, unknown> = {};
      if (await vault.adapter.exists("settings-phase.txt")) {
        const phase = await vault.adapter.read("settings-phase.txt");
        if (!["save", "restore", "verify"].includes(phase)) return;
        try {
          await checkSettings(this, phase, report);
        } catch (e) {
          report.error = String(e);
        }
        await vault.adapter.write(
          phase + ".json",
          JSON.stringify(report, null, 2),
        );
        return;
      }
      const check = (name: string, ok: boolean) => {
        report[name] = ok;
        if (!ok) throw Error(name);
      };
      try {
        if (vault.getAbstractFileByPath("Long.md")) {
          report.performance = await performanceRun(this);
          await vault.adapter.write(
            "result.json",
            JSON.stringify(report, null, 2),
          );
          return;
        }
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
        const { scroll, rail, root } = toc;
        const cm = toc.cm!;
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
        const mode = async (mode: string, source = false) => {
          await leaf.setViewState({
            type: "markdown",
            active: true,
            state: { file: "Probe.md", mode, source },
          });
          await wait(600);
          const pane = this.panes.get(view)!;
          report[mode + source] = [
            this.panes.size,
            pane?.lines.length,
            pane?.width,
            pane?.live,
          ];
          check(
            "one " + mode + source,
            !!pane &&
              view.contentEl.querySelectorAll(".glance-toc").length === 1,
          );
          return pane;
        };
        const source = await mode("source", true);
        source.jump(2);
        await wait(350);
        check(
          "Source Mode",
          !source.live &&
            view.editor.getCursor().line === 608 &&
            source.active === 2,
        );
        const read = await mode("preview");
        check("reading", !!read.reading && read.lines.length === 10);
        view.previewMode.applyScroll(371);
        await wait(400);
        report.long = read.active;
        check("long section", read.active === 0);
        read.jump(2);
        await wait(500);
        report.duplicate = [
          read.selected,
          read.active,
          view.previewMode.getScroll(),
        ];
        check(
          "T17 duplicate",
          read.selected === 2 &&
            Math.abs(view.previewMode.getScroll() - 608) < 2,
        );
        const image = read.scroll.querySelector("img");
        if (image) {
          const src = image.src;
          image.removeAttribute("src");
          await wait(150);
          image.src = src;
          await image.decode();
          await wait(200);
          check("T09 image", read.active === 2);
        }
        read.jump(3);
        await wait(350);
        const collapse = read.scroll.querySelector<HTMLElement>(
          ".el-h1 .heading-collapse-indicator",
        );
        check("fold control", !!collapse);
        collapse!.click();
        await wait(350);
        read.jump(5);
        await wait(450);
        report.fold = [read.active, read.selected];
        check("T09 parent", read.active === 3 && read.selected === 3);
        read.scroll
          .querySelector<HTMLElement>(
            ".el-h1.is-collapsed .heading-collapse-indicator",
          )
          ?.click();
        await wait(300);
        read.jump(0);
        read.scroll.dispatchEvent(new win.WheelEvent("wheel", { deltaY: 400 }));
        read.scroll.scrollTop += 400;
        await wait(400);
        check("T17 cancel", read.selected === -1);
        // Inject a stale source position in the test view to exercise the timeout.
        const saved = read.lines[0];
        read.lines[0] = 171;
        read.jump(0);
        await wait(1150);
        read.lines[0] = saved;
        check("T17 timeout", read.selected === -1 && read.active === 0);
        const split = w.getLeaf("split", "vertical");
        await split.setViewState({
          type: "markdown",
          active: true,
          state: { file: "Probe.md", mode: "source", source: false },
        });
        await wait(650);
        const other = this.panes.get(split.view as MarkdownView)!;
        report.split = [this.panes.size, other?.live, read.root.isConnected];
        const before = read.scroll.scrollTop;
        other.jump(2);
        await wait(400);
        check(
          "T06 split",
          this.panes.size === 2 &&
            read.root.isConnected &&
            other.active === 2 &&
            read.scroll.scrollTop === before,
        );
        w.moveLeafToPopout(split);
        await wait(1100);
        const pop = this.panes.get(split.view as MarkdownView)!;
        report.pop = [
          this.panes.size,
          pop?.win !== win,
          other.root.isConnected,
        ];
        check(
          "T14 popout",
          !!pop &&
            pop.win !== win &&
            !other.root.isConnected &&
            pop.root.isConnected,
        );
        split.detach();
        await wait(500);
        check("T14 close", this.panes.size === 1 && !pop.root.isConnected);
        const restored = await mode("source", false);
        restored.jump(8);
        await wait(350);
        restored.open(true);
        await wait(140);
        check("T10 focus", win.document.activeElement === restored.rows[8]);
        const key = (key: string) =>
          win.document.activeElement?.dispatchEvent(
            new win.KeyboardEvent("keydown", {
              key,
              bubbles: true,
              cancelable: true,
            }),
          );
        key("ArrowUp");
        check("T10 up", win.document.activeElement === restored.rows[7]);
        key("ArrowDown");
        check("T10 down", win.document.activeElement === restored.rows[8]);
        restored.panel.dispatchEvent(
          new win.WheelEvent("wheel", { bubbles: true, deltaY: 200 }),
        );
        check("T18 retained", restored.selected === 8);
        key("Escape");
        check("T10 escape", !restored.opened);
        restored.scroll.dispatchEvent(
          new win.WheelEvent("wheel", { deltaY: -200 }),
        );
        restored.scroll.scrollTop -= 200;
        await wait(240);
        check("T18 released", restored.selected === -1);
        const edit = async (text: string) => {
          view.editor.setValue(text);
          await wait(550);
          report["edit " + text] = restored.rows.map((r) => r.textContent);
        };
        await edit("# 하나\n## 둘\n```\n# 가짜\n```");
        const editedLabels = () =>
          restored.rows.map((r) => r.textContent).join();
        check("T05 add", editedLabels() === "하나,둘");
        await edit("# 하나\n## 수정");
        check("T05 rename", editedLabels() === "하나,수정");
        await edit("# 하나");
        check("T05 delete", editedLabels() === "하나");
        check("T19 one", restored.rail.getBoundingClientRect().height >= 40);
        await edit("문단");
        check("T05 empty", !restored.root.isConnected);
        check("T19 empty", !restored.open(true));
        await edit(
          "# [[2026-여행|여행]] **계획** `v1`\n\n> ## 인용\n\n> [!note]\n> # 콜아웃\n\n- # 목록\n\n## <b>문자</b>",
        );
        check(
          "T15 safe",
          restored.rows.length === 2 &&
            restored.rows[0].textContent === "여행 계획 v1" &&
            !restored.panel.querySelector("b,a"),
        );
        await edit("# 복귀");
        check(
          "restored",
          restored.root.isConnected && editedLabels() === "복귀",
        );
        for (const mode of ["preview", "source"]) {
          await leaf.setViewState({
            type: "markdown",
            active: true,
            state: { file: "Probe.md", mode, source: false },
          });
          await wait(500);
          check(
            "mode " + mode,
            view.contentEl.querySelectorAll(".glance-toc").length === 1,
          );
        }
        for (let n = 0; n < 20; n++) {
          for (const [mode, source] of [
            ["source", true],
            ["preview", false],
            ["source", false],
          ] as const) {
            await leaf.setViewState({
              type: "markdown",
              active: true,
              state: { file: "Probe.md", mode, source },
            });
            await wait(180);
            const pane = this.panes.get(view);
            if (
              !pane ||
              this.panes.size !== 1 ||
              !!pane.reading !== (mode === "preview") ||
              pane.live !== (mode === "source" && !source) ||
              view.contentEl.querySelectorAll(".glance-toc").length !== 1
            )
              throw Error("T13 " + n + " " + mode + " " + source);
          }
        }
        report["T13 cycles"] = 20;
      } catch (e) {
        report.error = String(e);
      }
      await vault.adapter.write("result.json", JSON.stringify(report, null, 2));
    });
  }
}
