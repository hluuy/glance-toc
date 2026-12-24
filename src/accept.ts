import { ui } from "./locale.ts";
import Glance from "./main.ts";
import { MarkdownView } from "obsidian";
import { performanceRun } from "./performance.ts";
import { checkSettings } from "./check-settings.ts";
import { measure } from "./measure.ts";
import { checkSteps } from "./check-steps.ts";
import { checkRegressions } from "./check-regressions.ts";
import { checkTheme } from "./check-theme.ts";
export default class Acceptance extends Glance {
  private testing = false;
  async onload() {
    await super.onload();
    if (this.testing) return;
    this.testing = true;
    const { workspace: w, vault } = this.app;
    w.onLayoutReady(async () => {
      if (
        vault.getName() !== "GlanceLab" ||
        !vault.getAbstractFileByPath("GlanceLabFixture.md")
      )
        return;
      const report: Record<string, unknown> = {};
      if (await vault.adapter.exists("theme-phase.txt")) {
        const phase = await vault.adapter.read("theme-phase.txt");
        if (!/^(Default|Minimal|AnuPpuccin)-(dark|light)$/.test(phase)) return;
        try {
          await checkTheme(this, phase, report);
        } catch (e) {
          report.error = String(e);
        }
        await vault.adapter.write(
          phase + ".json",
          JSON.stringify(report, null, 2),
        );
        return;
      }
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
        // Later checks rewrite Probe.md, so keep its original text for the steps.
        const fixture = await vault.adapter.read("Probe.md");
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
        const firstBar = rail.firstElementChild;
        const point = {
          bubbles: true,
          clientX: r.right - 5,
          clientY: r.top + 10,
        };
        move(true);
        scroll.dispatchEvent(
          new win.PointerEvent("pointerdown", { ...point, buttons: 1 }),
        );
        scroll.dispatchEvent(
          new win.PointerEvent("pointermove", { ...point, buttons: 1 }),
        );
        await wait(155);
        check("T16 drag", !toc.opened);
        scroll.dispatchEvent(new win.PointerEvent("pointerup", point));
        win.document.body.dispatchEvent(
          new win.PointerEvent("pointermove", point),
        );
        await wait(155);
        check("overlay ignored", !toc.opened);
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
        const hoverProbe = async () => {
          const el = toc.panel;
          const box = el.getBoundingClientRect();
          const init = {
            bubbles: true,
            clientX: box.left + 4,
            clientY: box.top + 5,
          };
          for (const kind of [
            "pointerover",
            "mouseover",
            "mouseenter",
            "mousemove",
          ]) {
            el.dispatchEvent(new win.MouseEvent(kind, init));
          }
          await wait(850);
          const labels = Array.from(
            win.document.querySelectorAll(".tooltip"),
          ).map((el) => el.textContent);
          el.dispatchEvent(
            new win.MouseEvent("mouseout", { ...init, relatedTarget: scroll }),
          );
          await wait(220);
          return labels;
        };
        await wait(190);
        report.tooltip = await hoverProbe();
        const labelId = toc.panel.getAttribute("aria-labelledby")!;
        check(
          "panel accessible name",
          !toc.panel.hasAttribute("aria-label") &&
            win.document.getElementById(labelId)?.textContent === ui.toc &&
            !toc.panel.hasAttribute("title"),
        );
        rows()[0].dispatchEvent(
          new win.PointerEvent("pointerover", { bubbles: true }),
        );
        check("short title silent", !rows()[0].hasAttribute("title"));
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
        check("rail reuse", rail.firstElementChild === firstBar);
        check(
          "active style",
          win.getComputedStyle(rows()[0], "::before").height === "14px" &&
            win.getComputedStyle(rows()[0], "::before").width === "3px" &&
            win.getComputedStyle(firstBar!).height === "4px",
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
        toc.open(true);
        check(
          "T10 keyboard override",
          toc.opened && win.document.activeElement === rows()[2],
        );
        toc.close();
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
        // Mode restoration can overwrite the fixture scroll. Verify the
        // viewport independently before asserting the plugin's active row.
        const arrivals: number[] = [];
        for (let attempt = 0; attempt < 3; attempt++) {
          view.previewMode.applyScroll(371);
          await wait(400);
          const line = view.previewMode.getScroll();
          arrivals.push(line);
          if (Math.abs(line - 371) < 2) break;
        }
        report.scrollAttempts = arrivals;
        report.scrollLine = view.previewMode.getScroll();
        check(
          "long section viewport",
          Math.abs(view.previewMode.getScroll() - 371) < 2,
        );
        report.long = read.active;
        check("long section", read.active === 0);
        const started = win.performance.now();
        read.jump(2);
        while (read.selected !== 2 && win.performance.now() - started < 1000)
          await wait(16);
        report.duplicateMs = win.performance.now() - started;
        check(
          "T17 deadline",
          read.selected === 2 && win.performance.now() - started <= 1000,
        );
        await wait(180);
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
        split.detach();
        await wait(400);
        const restored = await mode("source", false);
        restored.jump(8);
        await wait(350);
        restored.open(true);
        await wait(140);
        report.focusStart = [
          restored.opened,
          restored.active,
          win.document.hasFocus(),
          win.document.activeElement?.className,
        ];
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
        check(
          "T10 single tab stop",
          restored.rows.filter((row) => row.tabIndex === 0).length === 1 &&
            restored.rows[8].tabIndex === 0,
        );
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
        restored.open(true);
        key("Home");
        check("T10 home", win.document.activeElement === restored.rows[0]);
        key("End");
        check("T10 end", win.document.activeElement === restored.rows[9]);
        key("Enter");
        await wait(240);
        check(
          "T10 enter",
          !restored.opened && view.editor.getCursor().line === 960,
        );
        restored.open(true);
        const outside = view.contentEl.createEl("button", { text: "Next" });
        outside.focus();
        report.leaveStart = [
          win.document.hasFocus(),
          restored.inside,
          win.document.activeElement === outside,
          restored.panel.matches(":focus-within"),
        ];
        await wait(280);
        report.leaveEnd = [
          restored.opened,
          win.document.activeElement === outside,
        ];
        check(
          "T10 leave",
          !restored.opened && win.document.activeElement === outside,
        );
        outside.remove();
        const edit = async (text: string) => {
          view.editor.setValue(text);
          await wait(550);
          report["edit " + text] = restored.rows.map((r) => r.textContent);
        };
        await edit("# 하나\n## 둘\n```\n# 가짜\n```");
        const editedLabels = () =>
          restored.rows.map((r) => r.textContent).join();
        check("T05 add", editedLabels() === "하나,둘");
        check("T19 two", restored.rail.getBoundingClientRect().height >= 40);
        // Shift the fixture's content boundary, keeping the real scroll container.
        const body = restored.body!;
        const gap = measure(restored.scroll, body).gap;
        const transform = body.style.transform;
        try {
          for (const value of [32, 31, 20, 19]) {
            body.style.transform =
              "translateX(" + (gap - value - 0.001) + "px)";
            restored.layout();
            const width =
              restored.rail.firstElementChild?.getBoundingClientRect().width ??
              0;
            check(
              "T07 gap " + value,
              Math.abs(restored.width - (value === 19 ? 0 : value)) < 0.05 &&
                Math.abs(width - (value === 19 ? 0 : value * 0.75)) < 0.05,
            );
          }
          // A wide margin must not pull the rail away from the pane edge.
          body.style.transform = "translateX(" + (gap - 400) + "px)";
          restored.layout();
          const inner =
            restored.scroll.getBoundingClientRect().left +
            restored.scroll.clientLeft +
            restored.scroll.clientWidth;
          const edge = inner - restored.rail.getBoundingClientRect().right;
          report.wideEdge = edge;
          check("T07 wide edge", restored.width === 32 && edge <= 28.5);
          body.style.transform = "translateX(" + (gap - 19) + "px)";
          restored.layout();
          restored.open(true);
          await wait(200);
          check(
            "T19 narrow",
            restored.opened &&
              restored.panel.offsetTop === 8 &&
              restored.rail.childElementCount === 0,
          );
          key("Escape");
        } finally {
          body.style.transform = transform;
          restored.layout();
        }
        check("T07 restored", restored.rail.childElementCount === 2);
        const longTitle = "접근성 검사를 위한 긴 제목 ".repeat(5).trim();
        await edit("# " + longTitle + "\n## 짧은 제목");
        restored.open(false);
        restored.rows[0].dispatchEvent(
          new win.PointerEvent("pointerover", { bubbles: true }),
        );
        check("long hover title", restored.rows[0].title === longTitle);
        restored.close();
        restored.open(true);
        key("Home");
        const title =
          restored.root.querySelector<HTMLElement>(".glance-full-title")!;
        check(
          "T10 full title",
          !title.hidden &&
            title.textContent === longTitle &&
            title.clientHeight > 0,
        );
        key("ArrowDown");
        check("T10 title cleared", !!title.hidden);
        key("Escape");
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
        const popSplit = w.getLeaf("split", "vertical");
        await popSplit.setViewState({
          type: "markdown",
          active: true,
          state: { file: "Probe.md", mode: "source", source: false },
        });
        await wait(500);
        const prior = this.panes.get(popSplit.view as MarkdownView)!;
        w.moveLeafToPopout(popSplit);
        await wait(1100);
        const pop = this.panes.get(popSplit.view as MarkdownView)!;
        report.pop = [
          this.panes.size,
          pop?.win !== win,
          prior.root.isConnected,
        ];
        check(
          "T14 popout",
          !!pop &&
            pop.win !== win &&
            !prior.root.isConnected &&
            pop.root.isConnected,
        );
        popSplit.detach();
        await wait(500);
        check("T14 close", this.panes.size === 1 && !pop.root.isConnected);
        const main = this.panes.get(view)!;
        main.open(true);
        await wait(160);
        check(
          "T14 focus after close",
          main.opened && win.document.activeElement === main.rows[0],
        );
        main.close();
        // Exercise Component cleanup with a pending hover, using only the fixture plugin.
        for (let i = 0; i < 10; i++) {
          const old = this.panes.get(view)!;
          old.hover(true);
          this.unload();
          await wait(140);
          if (old.opened || old.root.isConnected || this.panes.size)
            throw Error("T12 unload " + i);
          this.load();
          for (
            let j = 0;
            j < 40 && !this.panes.get(view)?.root.isConnected;
            j++
          )
            await wait(30);
          if (
            view.contentEl.querySelectorAll(".glance-toc").length !== 1 ||
            this.panes.get(view) === old
          )
            throw Error("T12 reload " + i);
        }
        report["T12 component cycles"] = 10;
        await vault.create("Steps.md", fixture);
        await wait(500);
        await checkSteps(this, check, wait, report);
        await checkRegressions(this, check, wait);
      } catch (e) {
        report.error = String(e);
      }
      await vault.adapter.write("result.json", JSON.stringify(report, null, 2));
    });
  }
}
