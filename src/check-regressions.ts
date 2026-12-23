import type Glance from "./main.ts";
export async function checkRegressions(
  plugin: Glance,
  check: (name: string, ok: boolean) => void,
  wait: (ms: number) => Promise<void>,
) {
  const { vault, workspace } = plugin.app;
  const leaf = workspace.getLeaf(false);
  const body = Array.from(
    { length: 4 },
    (_, i) =>
      "# Section " + i + "\n\n" + ("paragraph " + i + "\n\n").repeat(45),
  ).join("");
  const prefix = "%%\n# hidden\n%%\n\n$$\n# hidden\n$$\n\n";
  const file = await vault.create("Changes.md", prefix + body);
  const open = async (mode: string) => {
    await leaf.setViewState({
      type: "markdown",
      active: true,
      state: { file: file.path, mode, source: false },
    });
    await wait(550);
    return plugin.current!;
  };
  const probe = async (name: string, first: number) => {
    const toc = plugin.current!;
    check(
      name + " lines",
      !!toc.reading && toc.lines.length === 4 && toc.lines[0] === first,
    );
    for (const i of [2, 0, 3, 1]) {
      toc.jump(i);
      for (let j = 0; j < 40 && toc.selected !== i; j++) await wait(30);
      check(name + " jump " + i, toc.selected === i);
      await wait(300);
      toc.scroll.scrollTop += 100;
      await wait(140);
      check(name + " track " + i, toc.selected === -1 && toc.active === i);
    }
  };
  const initial = await open("preview");
  check("initial blocks", initial.rows.length === 4);
  initial.rebuild();
  check("uncached blocks", initial.rows.length === 4);
  const editor = await open("source");
  editor.view.editor.replaceRange("added\n\nmore\n\n", { line: 0, ch: 0 });
  await wait(260);
  check("editing blocks", editor.rows.length === 4 && editor.lines[0] === 12);
  editor.jump(1);
  await wait(450);
  editor.scroll.scrollTop = editor.scroll.scrollHeight;
  await wait(350);
  check(
    "editor external scroll",
    editor.active === 3 && editor.selected === -1,
  );
  await editor.view.save();
  await open("preview");
  await probe("edited", 12);
  await vault.modify(file, "external\n\n" + (await vault.read(file)));
  await wait(1000);
  await probe("external", 14);
  await vault.rename(file, "Renamed.md");
  await wait(600);
  await probe("renamed", 14);
  const read = plugin.current!;
  read.jump(0);
  await wait(550);
  check("reading selection", read.selected === 0);
  read.view.previewMode.applyScroll(read.lines[2] + 10);
  await wait(500);
  check("reading external scroll", read.active === 2 && read.selected === -1);
}
