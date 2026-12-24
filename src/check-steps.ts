import { MarkdownView } from "obsidian";
import { foldEffect, foldedRanges, unfoldEffect } from "@codemirror/language";
import type Glance from "./main.ts";

// Next and previous heading commands in both an editor and Reading View.
export async function checkSteps(
  plugin: Glance,
  check: (name: string, ok: boolean) => void,
  wait: (ms: number) => Promise<void>,
  report: Record<string, unknown>,
) {
  const { app } = plugin;
  const { commands } = app as typeof app & {
    commands: { executeCommandById(id: string): boolean };
  };
  const run = (name: string) => commands.executeCommandById(name);
  const next = () => run("glance-toc:next-heading");
  const back = () => run("glance-toc:previous-heading");
  const leaf = app.workspace.getLeaf(false);
  for (const mode of ["source", "preview"]) {
    await leaf.setViewState({
      type: "markdown",
      active: true,
      state: { file: "Steps.md", mode, source: false },
    });
    await wait(700);
    const view = leaf.view as MarkdownView;
    const toc = plugin.panes.get(view)!;
    const last = toc.headings.length - 1;
    const at = (name: string, index: number) => {
      report["steps " + mode + " " + name] = [toc.active, toc.selected, index];
      check(
        "T21 " + mode + " " + name,
        toc.active === index && toc.selected === index,
      );
    };
    const top = () => {
      const h = toc.reading
        ? toc.reading.headingTop(toc.lines[toc.active])
        : toc.cm!.documentTop +
          toc.cm!.lineBlockAt(
            toc.cm!.state.doc.line(toc.lines[toc.active] + 1).from,
          ).top;
      return (h ?? NaN) - toc.scroll.getBoundingClientRect().top;
    };
    const scroll = async (delta: number) => {
      toc.scroll.dispatchEvent(new toc.win.WheelEvent("wheel"));
      toc.scroll.scrollTop += delta;
      await wait(400);
    };
    toc.cancelJump();
    await scroll(-toc.scroll.scrollHeight);
    check("T21 " + mode + " intro", toc.active === -1);
    back();
    await wait(300);
    check("T21 " + mode + " before first", toc.selected === -1);
    next();
    await wait(600);
    at("first", 0);
    report["steps " + mode + " top"] = [top(), toc.offset];
    check("T21 " + mode + " aligned", Math.abs(top() - toc.offset) < 3);
    await scroll(400);
    check(
      "T21 " + mode + " inside section",
      toc.selected === -1 && toc.active === 0,
    );
    back();
    await wait(600);
    at("section start", 0);
    check("T21 " + mode + " realigned", Math.abs(top() - toc.offset) < 3);
    next();
    next();
    next();
    await wait(900);
    at("repeated", 3);
    back();
    await wait(700);
    at("previous", 2);
    toc.jump(last);
    await wait(900);
    next();
    await wait(300);
    at("after last", last);

    // Stepping must pass a folded section without opening it.
    const parent = toc.parent.findIndex(
      (p, i) => p >= 0 && toc.parent[i + 1] !== undefined && p === i - 1,
    );
    const owner = toc.parent[parent];
    const level = toc.headings[owner].level;
    const after = toc.headings.findIndex(
      (h, i) => i > owner && h.level <= level,
    );
    report["steps " + mode + " fold"] = [owner, after];
    toc.jump(owner);
    await wait(900);
    const toggle = async (fold: boolean) => {
      // Obsidian's fold command needs window focus, so fold the range directly.
      if (toc.cm) {
        const { doc } = toc.cm.state;
        const range = {
          from: doc.line(toc.lines[owner] + 1).to,
          to: doc.line(toc.lines[after]).from - 1,
        };
        toc.cm.dispatch({
          effects: (fold ? foldEffect : unfoldEffect).of(range),
        });
      } else
        toc.scroll
          .querySelectorAll<HTMLElement>(
            ".markdown-preview-section > div:has(> :is(h1,h2,h3,h4,h5,h6))",
          )
          .forEach((el) => {
            const h = toc.reading!.headingTop(toc.lines[owner]);
            const own = el.querySelector("h1,h2,h3,h4,h5,h6")!;
            if (h === own.getBoundingClientRect().top)
              own
                .querySelector<HTMLElement>(".heading-collapse-indicator")
                ?.click();
          });
      await wait(450);
    };
    await toggle(true);
    next();
    await wait(900);
    at("skips fold", after);
    back();
    await wait(900);
    at("back over fold", owner);
    if (toc.cm)
      check(
        "T21 " + mode + " stays folded",
        foldedRanges(toc.cm.state).size > 0,
      );
    else
      check(
        "T21 " + mode + " stays folded",
        !!toc.scroll.querySelector(".is-collapsed"),
      );
    await toggle(false);
    next();
    await wait(900);
    at("unfolded", owner + 1);
    plugin.preferences = { ...plugin.preferences, depth: 1 };
    toc.configure(plugin.preferences);
    toc.jump(0);
    await wait(700);
    next();
    await wait(900);
    check(
      "T21 " + mode + " depth",
      toc.headings.every((h) => h.level === 1) &&
        toc.selected === Math.min(1, toc.headings.length - 1),
    );
    plugin.preferences = { ...plugin.preferences, depth: 6 };
    toc.configure(plugin.preferences);
    await wait(200);
  }
}
