// Run with Node 24+ after packaging the ZIP. Only the production files enter this vault.
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  readdirSync,
  renameSync,
} from "node:fs";
import { execFileSync, spawn } from "node:child_process";
import { join, resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { blockCases } from "./block-cases.mjs";
import assert from "node:assert/strict";
import Launcher from "obsidian-launcher";

const { version } = JSON.parse(readFileSync("manifest.json", "utf8"));
mkdirSync(".lab", { recursive: true });
const root = mkdtempSync(resolve(".lab/release-"));
const vault = join(root, "ReleaseLab");
const config = join(vault, ".obsidian");
const plugins = join(config, "plugins");
const folder = join(plugins, "glance-toc");
mkdirSync(plugins, { recursive: true });
const install = () => {
  execFileSync(
    "powershell.exe",
    [
      "-NoProfile",
      "-Command",
      "$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::ExtractToDirectory($env:GLANCE_ZIP, $env:GLANCE_PLUGINS)",
    ],
    {
      env: {
        ...process.env,
        GLANCE_ZIP: resolve("dist", "glance-toc-" + version + ".zip"),
        GLANCE_PLUGINS: plugins,
      },
      windowsHide: true,
    },
  );
  assert.deepEqual(readdirSync(folder).sort(), [
    "main.js",
    "manifest.json",
    "styles.css",
  ]);
  for (const f of readdirSync(folder))
    assert(readFileSync(join(folder, f)).equals(readFileSync(f)), f);
};
install();
writeFileSync(join(vault, "Release.md"), "# Alpha\n\n## Beta\n");
writeFileSync(join(config, "community-plugins.json"), '["glance-toc"]');
const profile = await new Launcher().setupConfigDir({
  vault,
  appVersion: "1.16.2",
  installerVersion: "1.15.1",
  appPath: join(process.env.APPDATA, "obsidian", "obsidian-1.16.2.asar"),
});
const child = spawn(
  process.env.OBSIDIAN_EXE ||
    join(process.env.LOCALAPPDATA, "Programs", "Obsidian", "Obsidian.exe"),
  [
    "--user-data-dir=" + profile,
    "--remote-debugging-address=127.0.0.1",
    "--remote-debugging-port=0",
    "--disable-background-timer-throttling",
  ],
  {
    windowsHide: true,
    env: { ...process.env, APPDATA: root },
    stdio: "ignore",
  },
);
async function until(fn) {
  for (let i = 0; i < 100; i++) {
    const value = await fn();
    if (value) return value;
    await wait(200);
  }
  throw Error("Timeout " + fn);
}
let ws;
try {
  const portFile = join(profile, "DevToolsActivePort");
  await until(() => existsSync(portFile));
  const port = Number(readFileSync(portFile, "utf8").split("\n")[0]);
  const page = await until(async () =>
    (
      await (await fetch("http://127.0.0.1:" + port + "/json/list")).json()
    ).find((p) => p.type === "page" && p.url.startsWith("app://obsidian.md/")),
  );
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await until(() => ws.readyState === 1);
  let id = 0;
  const run = (expression) =>
    new Promise((resolve, reject) => {
      const seq = ++id;
      const timeout = setTimeout(() => reject(Error("Timeout")), 10000);
      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.id !== seq) return;
        clearTimeout(timeout);
        if (msg.error || msg.result.exceptionDetails)
          reject(Error(JSON.stringify(msg)));
        else resolve(msg.result.result.value);
      };
      ws.send(
        JSON.stringify({
          id: seq,
          method: "Runtime.evaluate",
          params: { expression, awaitPromise: true, returnByValue: true },
        }),
      );
    });
  await until(() =>
    run(
      "globalThis.app?.vault?.getName?.()==='ReleaseLab' && app.workspace?.layoutReady",
    ),
  );
  await run(
    "app.workspace.getLeaf(false).openFile(app.vault.getFileByPath('Release.md'))",
  );
  const rows = () =>
    run(
      "Array.from(document.querySelectorAll('.glance-row'),el=>el.textContent).join(',')",
    );
  await until(async () => (await rows()) === "Alpha,Beta");
  console.log("installed", version);
  await run("app.plugins.disablePluginAndSave('glance-toc')");
  assert.equal(await rows(), "");
  console.log("disabled");
  renameSync(folder, join(root, "previous"));
  install();
  await run(
    "app.plugins.loadManifests().then(()=>app.plugins.enablePluginAndSave('glance-toc'))",
  );
  await until(async () => (await rows()) === "Alpha,Beta");
  console.log("reinstalled", version);
  // Check the production bundle during the debounce window before disk indexing.
  for (const body of [
    "Shell PID is $$ here",
    "format %%d here",
    "    echo $$",
    "> ```sh\n> echo $$\n> ```",
    "1. item\n\n    ```sh\n    echo $$\n    ```",
  ]) {
    const note = ["# A", body, "# B", "text", "# C"].join("\n\n");
    const line = note.split("\n").indexOf("text");
    await run(
      `app.workspace.activeLeaf.view.editor.setValue(${JSON.stringify(note)})`,
    );
    await wait(350);
    assert.equal(await rows(), "A,B,C", body);
    await run(
      `app.workspace.activeLeaf.view.editor.replaceRange("!", {line:${line},ch:4})`,
    );
    await wait(300);
    assert.equal(await rows(), "A,B,C", body);
  }
  for (const { name, note, expected } of blockCases) {
    await run(
      `app.workspace.activeLeaf.view.editor.setValue(${JSON.stringify(note)})`,
    );
    await wait(300);
    assert.equal(
      await rows(),
      expected.map(([, label]) => label).join(","),
      name,
    );
  }
  console.log("editor regressions passed", 5 + blockCases.length);
} finally {
  ws?.close();
  child.kill();
}
