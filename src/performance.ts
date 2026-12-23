import type Glance from "./main.ts";
import { apiVersion } from "obsidian";

export async function performanceRun(plugin: Glance) {
  return {
    live: await measureMode(plugin, "source"),
    reading: await measureMode(plugin, "preview"),
  };
}
async function measureMode(plugin: Glance, mode: string) {
  const leaf = plugin.app.workspace.getLeaf(false);
  await leaf.setViewState({
    type: "markdown",
    active: true,
    state: { file: "Long.md", mode, source: false },
  });
  const win = leaf.view.containerEl.ownerDocument.defaultView!;
  const wait = (ms: number) =>
    new Promise<void>((resolve) => win.setTimeout(resolve, ms));
  await wait(1200);
  const toc = plugin.current!;
  const { scroll, rail } = toc;
  if (toc.rows.length !== 500 || (mode === "source" ? !toc.live : !toc.reading))
    throw Error("Long fixture not ready");
  const fades = () =>
    [rail.firstElementChild, rail.lastElementChild].map((el) =>
      el?.classList.contains("is-faded"),
    );
  // Mode switches may restore the previous run's end position.
  scroll.scrollTop = 0;
  await wait(500);
  const intro = fades();
  scroll.scrollTop = scroll.scrollHeight / 2;
  await wait(500);
  const middle = fades();
  const before = scroll.scrollTop;
  toc.open(true);
  await wait(250);
  const current = toc.rows[toc.active].getBoundingClientRect();
  const panel = toc.panel.getBoundingClientRect();
  const centered = current.top >= panel.top && current.bottom <= panel.bottom;
  toc.panel.scrollTop = toc.panel.scrollHeight;
  await wait(150);
  const isolated =
    Math.abs(scroll.scrollTop - before) < 2 && toc.panel.scrollTop > 0;
  toc.close();
  scroll.scrollTop = 0;
  await wait(600);
  const samples: number[] = [];
  let layouts = 0,
    rebuilds = 0;
  const update = toc.updatePosition.bind(toc);
  const layout = toc.layout.bind(toc);
  const rebuild = toc.rebuild.bind(toc);
  toc.layout = () => {
    layouts++;
    layout();
  };
  toc.rebuild = (cache) => {
    rebuilds++;
    rebuild(cache);
  };
  toc.updatePosition = () => {
    const t = win.performance.now();
    update();
    samples.push(win.performance.now() - t);
  };
  const start = win.performance.now();
  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsed = win.performance.now() - start;
      scroll.scrollTop =
        Math.min(1, elapsed / 30000) *
        (scroll.scrollHeight - scroll.clientHeight);
      if (elapsed < 30000) win.requestAnimationFrame(step);
      else resolve();
    };
    step();
  });
  const duration = win.performance.now() - start;
  await wait(400);
  samples.sort((a, b) => a - b);
  const end = fades();
  return {
    apiVersion,
    platform: win.navigator.platform,
    cores: win.navigator.hardwareConcurrency,
    theme: "default",
    mode: toc.live ? "Live Preview" : "Reading",
    duration,
    headings: toc.rows.length,
    bodyLines: 10000,
    samples: samples.length,
    p95: samples[Math.ceil(samples.length * 0.95) - 1],
    layouts,
    rebuilds,
    active: toc.active,
    centered,
    isolated,
    intro,
    middle,
    end,
  };
}
