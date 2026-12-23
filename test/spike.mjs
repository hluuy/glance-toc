import {
  mkdirSync,
  writeFileSync,
  copyFileSync,
  existsSync,
  readFileSync,
  mkdtempSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import Launcher from "obsidian-launcher";
import assert from "node:assert/strict";
const accept = process.argv.includes("--accept");
const perf = process.argv.includes("--perf");
const settings = process.argv.includes("--settings");
const themes = process.argv.includes("--themes");
const attempts = perf ? 220 : 180;
const exe =
  process.env.OBSIDIAN_EXE ||
  join(process.env.LOCALAPPDATA, "Programs", "Obsidian", "Obsidian.exe");
mkdirSync(".lab", { recursive: true });
const root = mkdtempSync(resolve(".lab/run-"));
const vault = join(root, "GlanceLab");
const config = join(vault, ".obsidian"),
  plugin = join(config, "plugins", "glance-toc");
mkdirSync(plugin, { recursive: true });
writeFileSync(join(vault, "GlanceLabFixture.md"), "Glance TOC test fixture");
const json = (file, obj) => writeFileSync(file, JSON.stringify(obj));

const update = join(process.env.APPDATA, "obsidian", "obsidian-1.16.2.asar");
const makeProfile = (language) =>
  new Launcher().setupConfigDir({
    localStorage: language ? { language } : undefined,
    vault,
    appVersion: "1.16.2",
    installerVersion: "1.15.1",
    appPath: update,
  });
json(join(config, "community-plugins.json"), ["glance-toc"]);
json(join(config, "app.json"), { readableLineLength: true, foldHeading: true });
for (const f of ["main.js", "manifest.json", "styles.css"])
  copyFileSync(
    f === "main.js" ? (accept ? ".lab/accept.js" : ".lab/main.js") : f,
    join(plugin, f),
  );
const paragraphs = (n) =>
  Array.from({ length: n }, (_, i) => "문단 " + i + "\n").join("\n");
writeFileSync(
  join(vault, "Probe.md"),
  [
    paragraphs(60),
    "# 개요",
    paragraphs(240),
    "## 이미지",
    "![[delay.svg]]",
    "## 개요",
    paragraphs(80),
    "# 부모",
    "## 자식",
    "### 손자",
    "#### 레벨4",
    "##### 레벨5",
    "###### 레벨6",
    paragraphs(80),
    "```",
    "## 가짜",
    "```",
    "| A | B |\n|---|---|\n| " + "W".repeat(250) + " | B |",
    "~~~\n" + "W".repeat(250) + "\n~~~",
    "![[delay.svg|1800]]",
    "# 마지막",
  ].join("\n\n"),
);
writeFileSync(
  join(vault, "delay.svg"),
  '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="260"><rect width="500" height="260" fill="teal"/></svg>',
);
console.log(root);
if (perf) {
  const blocks = Array.from({ length: 500 }, (_, i) =>
    [
      "# Section " + i,
      ...Array.from({ length: 20 }, (_, n) => "Body " + i + " " + n),
      ...(i % 20 === 0
        ? [
            "",
            "| Left | Right |",
            "|---|---|",
            "| " + "W".repeat(300) + " | text |",
            "",
            "~~~",
            "X".repeat(300),
            "~~~",
            "",
            "![[delay.svg|1800]]",
          ]
        : []),
      "",
    ].join("\n"),
  );
  writeFileSync(
    join(vault, "Long.md"),
    ["Introduction\n".repeat(80), ...blocks].join("\n"),
  );
}
const results = [];
const matrix = ["Default", "Minimal", "AnuPpuccin"].flatMap((theme) => [
  theme + "-light",
  theme + "-dark",
]);
if (themes)
  await new Launcher().installThemes(vault, [
    { name: "Minimal", version: "9.1.4", enabled: false },
    { name: "AnuPpuccin", version: "1.6.1", enabled: false },
  ]);
for (const phase of themes
  ? matrix
  : settings
    ? ["save", "restore", "verify"]
    : ["result"]) {
  if (settings) writeFileSync(join(vault, "settings-phase.txt"), phase);
  const [name, mode] = phase.split("-");
  const language = mode === "light" ? "en" : "ko";
  if (themes) {
    writeFileSync(join(vault, "theme-phase.txt"), phase);
    json(join(config, "appearance.json"), {
      cssTheme: name === "Default" ? "" : name,
      theme: mode === "light" ? "moonstone" : "obsidian",
    });
  }
  const profile = await makeProfile(themes ? language : undefined);
  const child = spawn(
    exe,
    [
      "--user-data-dir=" + profile,
      "--disable-background-networking",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding",
      "--disable-background-timer-throttling",
    ],
    {
      windowsHide: true,
      env: { ...process.env, APPDATA: root },
      stdio: "ignore",
    },
  );
  const report = join(vault, phase + ".json");
  try {
    for (let i = 0; i < attempts; i++) {
      await wait(500);
      if (existsSync(report)) {
        const raw = readFileSync(report, "utf8");
        if (!raw.trim().endsWith("}")) {
          if (i === attempts - 1) throw Error("Incomplete report");
          continue;
        }
        const data = JSON.parse(raw);
        console.log(JSON.stringify(data));
        assert(!data.error, data.error);
        if (themes) {
          assert.equal(data.language, language);
          assert.equal(data.mode, mode);
          assert(data.verified);
          results.push(data);
          break;
        }
        if (settings) {
          assert.equal(data.phase, phase);
          results.push(data);
          break;
        }
        if (accept) {
          if (perf) {
            for (const result of [
              data.performance.live,
              data.performance.reading,
            ]) {
              assert(
                result.samples > 0 &&
                  result.p95 <= 4 &&
                  result.active === 499 &&
                  result.rebuilds === 0,
              );
            }
          } else assert(data["T05 empty"]);
          copyFileSync(report, perf ? ".lab/perf.json" : ".lab/accept.json");
          break;
        }
        assert.equal(data.lines.length, 10);
        assert.equal(data.duplicate.status, "visible");
        assert.equal(data.duplicate.adjustments, 1);
        assert.equal(data.long.headings.length, 0);
        assert.equal(data.long.index, 0);
        assert(data.image.height > 0);
        assert.notEqual(data.image.before.scroll, data.image.after.scroll);
        assert(
          data.after.headings.some(
            ([line, y]) => line === data.lines[2] && Math.abs(y - 24) < 2,
          ),
        );
        assert.equal(data.live.source, false);
        assert.equal(data.source.source, true);
        assert.equal(data.child.status, "ancestor");
        assert.equal(data.failure.status, "timeout");
        assert(data.failure.ms >= 1000 && data.failure.ms < 1100);
        for (const mode of [data.live, data.source]) {
          assert(
            mode.samples.every(
              (s) => s.cursor === 0 && s.index === (s.y <= 24 ? 2 : 1),
            ),
          );
          assert.equal(mode.margin.hit, mode.endMargin.hit);
        }
        for (const pane of [data.split, data.pop]) {
          assert.equal(pane.before[0], pane.after[0]);
          assert.notEqual(pane.before[1], pane.after[1]);
        }
        assert(
          data.pop.distinct && data.pop.owner && data.pop.migrations === 1,
        );
        copyFileSync(report, ".lab/latest.json");
        break;
      }
      if (child.exitCode !== null || i === attempts - 1)
        throw Error("No probe report. Exit " + child.exitCode);
    }
  } finally {
    if (child.exitCode === null) child.kill();
  }
  if (settings || themes) await wait(750);
}
if (themes) writeFileSync(".lab/themes.json", JSON.stringify(results, null, 2));
if (settings)
  writeFileSync(".lab/settings.json", JSON.stringify(results, null, 2));
