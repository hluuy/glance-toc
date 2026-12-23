import { context } from "esbuild";
const ctx = await context({
  entryPoints: [process.argv.includes("--lab") ? "src/lab.ts" : "src/main.ts"],
  bundle: true,
  format: "cjs",
  outfile: process.argv.includes("--lab") ? ".lab/main.js" : "main.js",
  external: ["obsidian", "@codemirror/*"],
  target: "es2022",
  logLevel: "info",
});
if (process.argv.includes("--watch")) await ctx.watch();
else {
  await ctx.rebuild();
  await ctx.dispose();
}
