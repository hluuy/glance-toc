import { getLanguage, apiVersion } from "obsidian";
import type Glance from "./main.ts";
import { ui } from "./locale.ts";
export async function checkTheme(
  plugin: Glance,
  phase: string,
  report: Record<string, unknown>,
) {
  const leaf = plugin.app.workspace.getLeaf(false);
  const win = leaf.view.containerEl.ownerDocument.defaultView!;
  const doc = win.document;
  const wait = (ms: number) =>
    new Promise<void>((resolve) => win.setTimeout(resolve, ms));
  const [theme] = phase.split("-");
  await leaf.setViewState({
    type: "markdown",
    active: true,
    state: { file: "Probe.md", mode: "source", source: false },
  });
  await wait(850);
  const language = getLanguage();
  const mode = doc.body.classList.contains("theme-dark") ? "dark" : "light";
  const section = plugin.settingsTab.getSettingDefinitions()[0];
  const heading = "heading" in section ? section.heading : null;
  const activeTheme =
    theme === "Default" ||
    Array.from(doc.querySelectorAll("style")).some(
      (el) =>
        el.textContent?.toLowerCase().includes(theme.toLowerCase()) &&
        el.textContent.length > 30000,
    );
  Object.assign(report, {
    apiVersion,
    theme,
    activeTheme,
    mode,
    language,
    heading,
    command: ui.open,
  });
  if (!activeTheme) throw Error("Theme CSS missing");
  if (heading !== (language === "ko" ? "목차 표시" : "Appearance"))
    throw Error("Language mismatch");
  for (const [key, mode, source] of [
    ["live", "source", false],
    ["source", "source", true],
    ["read", "preview", false],
  ] as const) {
    await leaf.setViewState({
      type: "markdown",
      active: true,
      state: { file: "Probe.md", mode, source },
    });
    await wait(500);
    const pane = plugin.current!;
    const sample = pane.body?.querySelector<HTMLElement>(
      pane.cm ? ":scope > .cm-line:not(.HyperMD-codeblock)" : ":scope > .el-p",
    );
    const clearance = sample
      ? pane.rail.getBoundingClientRect().left -
        sample.getBoundingClientRect().right
      : null;
    report[key + "Clearance"] = clearance;
    if (
      theme === "Minimal" &&
      (!pane.width || clearance === null || clearance < -1)
    )
      throw Error("Minimal margin " + key + " " + pane.width);
    pane.jump(2);
    await wait(450);
    pane.open(true);
    await wait(200);
    const label = doc.getElementById(
      pane.panel.getAttribute("aria-labelledby")!,
    );
    const row = pane.rows[2];
    const marker = win.getComputedStyle(row, "::before");
    const panel = pane.panel.getBoundingClientRect();
    const view = pane.scroll.getBoundingClientRect();
    const color = win.getComputedStyle(pane.panel).backgroundColor;
    report[key] = {
      name: label?.textContent,
      rows: pane.rows.length,
      bar: pane.width,
      marker: marker.backgroundColor,
      background: color,
      font: win.getComputedStyle(row).fontSize,
    };
    if (
      label?.textContent !== ui.toc ||
      pane.panel.hasAttribute("aria-label") ||
      pane.rows.length !== 10 ||
      pane.active !== 2 ||
      marker.width !== "3px" ||
      marker.height !== "14px" ||
      panel.width < 100 ||
      panel.left < view.left - 1 ||
      panel.right > view.right + 1 ||
      panel.height > view.height * 0.7 + 1
    )
      throw Error("Layout " + key);
    pane.root.style.setProperty("--font-ui-small", "20px");
    if (row.clientHeight < 36) throw Error("Large font");
    pane.root.style.removeProperty("--font-ui-small");
    pane.configure({
      ...plugin.preferences,
      themeAccent: false,
      color: report.mode === "dark" ? "#000000" : "#ffffff",
    });
    if (
      !pane.root.hasClass("glance-low-contrast") ||
      win.getComputedStyle(row, "::before").boxShadow === "none"
    )
      throw Error("Accent edge " + key);
    pane.configure(plugin.preferences);
    pane.close();
  }
  report.verified = true;
}
