import type Glance from "./main.ts";
import { defaults, type Preferences } from "./settings.ts";
import { MarkdownView, Setting } from "obsidian";

const custom: Preferences = {
  side: "left",
  depth: 2,
  openDelay: 300,
  closeDelay: 400,
  themeAccent: false,
  color: "#138477",
  baseline: "percent",
  percent: 20,
  pixels: 58,
  themeFont: false,
  fontSize: 16,
  spacing: 20,
  opacity: 80,
};
export async function checkSettings(
  plugin: Glance,
  phase: string,
  report: Record<string, unknown>,
) {
  const tab = plugin.settingsTab;
  const w = plugin.app.workspace;
  const leaf = w.getLeaf(false);
  const win = leaf.view.containerEl.ownerDocument.defaultView!;
  const wait = (ms: number) =>
    new Promise<void>((resolve) => win.setTimeout(resolve, ms));
  const check = (key: string, ok: boolean) => {
    report[key] = ok;
    if (!ok) throw Error(key);
  };
  report.phase = phase;
  report.loaded = plugin.preferences;
  const equal = (settings: Preferences) =>
    Object.entries(settings).every(
      ([k, v]) => plugin.preferences[k as keyof Preferences] === v,
    );
  check("startup", equal(phase === "restore" ? custom : defaults));
  const state = (mode: string, source = false) => ({
    type: "markdown",
    active: true,
    state: { file: "Probe.md", mode, source },
  });
  await leaf.setViewState(state("source"));
  await wait(650);
  const editor = plugin.panes.get(leaf.view as MarkdownView)!;
  check(
    "startup outline",
    editor.lines.length === (phase === "restore" ? 6 : 10),
  );
  if (phase === "verify") return;
  if (phase === "restore") {
    const reset = tab.getSettingDefinitions().at(-1)!;
    if (!("render" in reset) || !reset.render) throw Error("missing reset");
    const setting = new Setting(win.document.createElement("div"));
    reset.render(setting, {} as import("obsidian").SettingGroup);
    setting.controlEl.querySelector("button")!.click();
    await wait(500);
    check(
      "reset",
      equal(defaults) &&
        editor.lines.length === 10 &&
        !editor.root.hasClass("is-left"),
    );
    return;
  }
  const split = w.getLeaf("split", "vertical");
  try {
    await split.setViewState(state("preview"));
    await wait(600);
    const reading = plugin.panes.get(split.view as MarkdownView)!;
    report.readStart = [
      reading.lines.length,
      reading.text().length,
      reading.file?.path,
      reading.view.file?.path,
      reading.allHeadings.length,
      reading.root.isConnected,
    ];
    const defs = tab
      .getSettingDefinitions()
      .flatMap((group) => ("items" in group ? (group.items ?? []) : []));
    const controls = defs.filter((item) => "control" in item && item.control);
    check("settings registered", controls.length === 13);
    for (const [key, value] of Object.entries(custom)) {
      await tab.setControlValue(key, key === "depth" ? String(value) : value);
    }
    await wait(200);
    check("saved", equal(custom));
    for (const [name, pane] of [
      ["live", editor],
      ["reading", reading],
    ] as const) {
      const rect = pane.root.getBoundingClientRect();
      const viewport = pane.scroll.getBoundingClientRect();
      report[name] = [
        pane.lines.length,
        pane.width,
        rect.left - viewport.left,
        pane.offset,
      ];
      check(
        name + " placement",
        pane.root.hasClass("is-left") &&
          rect.left >= viewport.left - 1 &&
          rect.right < viewport.left + viewport.width / 2,
      );
      check(
        name + " depth",
        pane.lines.length === 6 && pane.headings.every((h) => h.level <= 2),
      );
      check(
        name + " accent",
        pane.root.style.getPropertyValue("--glance-accent") === custom.color,
      );
      const panel = win.getComputedStyle(pane.panel);
      const row = win.getComputedStyle(pane.rows[0]);
      report[name + " panel"] = [
        row.fontSize,
        row.height,
        panel.maxWidth,
        panel.backgroundColor,
      ];
      check(
        name + " panel style",
        row.fontSize === "16px" &&
          Math.abs(parseFloat(row.height) - 42.4) < 0.1 &&
          /\/ 0\.8\)$/.test(panel.backgroundColor),
      );
      pane.jump(2);
      await wait(400);
      const top = pane.cm
        ? pane.cm.documentTop +
          pane.cm.lineBlockAt(pane.cm.state.selection.main.head).top
        : Array.from(pane.scroll.querySelectorAll("h2"))
            .find((h) => h.textContent?.includes("개요"))
            ?.getBoundingClientRect().top;
      report[name + " y"] = Number(top) - viewport.top;
      check(
        name + " alignment",
        pane.selected === 2 &&
          Math.abs(Number(top) - viewport.top - viewport.height * 0.2) < 2,
      );
    }
    editor.hover(true);
    await wait(155);
    check("open waits", !editor.opened);
    await wait(230);
    check("opens", editor.opened);
    editor.hover(false);
    await wait(250);
    check("close waits", editor.opened);
    await wait(220);
    check("closes", !editor.opened);
    await split.setViewState(state("source", true));
    await wait(600);
    const source = plugin.panes.get(split.view as MarkdownView)!;
    check(
      "source inherits",
      !source.live &&
        !!source.cm &&
        source.lines.length === 6 &&
        source.root.hasClass("is-left"),
    );
    await tab.setControlValue("baseline", "pixels");
    source.jump(2);
    await wait(400);
    const cm = source.cm!;
    check(
      "pixel alignment",
      Math.abs(
        cm.documentTop +
          cm.lineBlockAt(cm.state.selection.main.head).top -
          source.scroll.getBoundingClientRect().top -
          58,
      ) < 2,
    );
    await tab.setControlValue("baseline", "percent");
  } finally {
    split.detach();
  }
}
