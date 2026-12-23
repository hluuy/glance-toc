import { context } from "esbuild";
import { readFileSync } from "node:fs";
const licenses = ["common", "highlight", "markdown"].map(
  (name) =>
    "/* @lezer/" +
    name +
    "\n" +
    readFileSync("node_modules/@lezer/" + name + "/LICENSE", "utf8") +
    "\n*/",
);
const ctx = await context({
  banner: { js: licenses.join("\n") },
  entryPoints: [
    process.argv.includes("--accept")
      ? "src/accept.ts"
      : process.argv.includes("--lab")
        ? "src/lab.ts"
        : "src/main.ts",
  ],
  bundle: true,
  format: "cjs",
  outfile: process.argv.includes("--accept")
    ? ".lab/accept.js"
    : process.argv.includes("--lab")
      ? ".lab/main.js"
      : "main.js",
  external: ["obsidian", "@codemirror/*"],
  target: "es2022",
  logLevel: "info",
});
if (process.argv.includes("--watch")) await ctx.watch();
else {
  await ctx.rebuild();
  await ctx.dispose();
}
