# Glance TOC

[한국어](README.ko.md)

A lightweight, Notion-style floating table of contents for **Obsidian Desktop**. Glance at the edge of your note to see where you are, hover to open the outline, and click a heading to jump to it.

![Glance TOC demo](docs/assets/demo.gif)

| Dark mode | Light mode |
| :---: | :---: |
| ![Glance TOC in dark mode](docs/assets/preview-dark.png) | ![Glance TOC in light mode](docs/assets/preview-light.png) |

## Features

- Highlights the heading you are reading as you scroll, wherever your cursor is.
- Works in Live Preview, Source Mode and Reading View.
- Tracks each split pane and pop-out window separately.
- Hides the rail when the margin is too narrow, so it stays out of the way of your text.
- Follows your theme and Obsidian's language (English or Korean).
- Makes no network requests and never modifies your notes.

## Installation

1. Open **Settings → Community plugins → Browse** in Obsidian.
2. Search for **Glance TOC**, then install and enable it.

To install manually, download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/hluuy/glance-toc/releases/latest) into `<your-vault>/.obsidian/plugins/glance-toc/`, then restart Obsidian and enable the plugin.

## Usage

Hover over the rail at the edge of a note to open the outline, then click a heading to jump to it.

To use the keyboard, run **Glance TOC: Open table of contents** from the command palette or assign it a hotkey. This also works when the rail is hidden.

To move without opening the outline, assign hotkeys to **Go to next heading** and **Go to previous heading** in **Settings → Hotkeys**.

While the outline is open:

| Key | Action |
| --- | --- |
| `↑` / `↓` | Previous or next heading |
| `Home` / `End` | First or last heading |
| `Enter` | Jump to the heading |
| `Esc` | Close |

## Settings

Change the rail's side, heading depth, accent color, font size, heading spacing, background opacity, hover delays and where the current heading changes.

![Glance TOC settings](docs/assets/settings-dark.png)

This example uses a custom accent color, larger text, tighter spacing and a translucent background:

![Glance TOC with a custom accent color, larger text and a translucent panel](docs/assets/preview-custom.png)

## Compatibility

- Requires Obsidian 1.16.2 or later on desktop.
- Tested on Windows with the Default, Minimal and AnuPpuccin themes. Not yet tested on macOS.
- In Reading View, jumping to a heading inside a folded section takes you to its nearest visible parent.

## Feedback

Found a bug or have an idea? [Open an issue](https://github.com/hluuy/glance-toc/issues). For bugs, include your Obsidian version, operating system and theme. English and Korean are both welcome.

## More

See the [changelog](CHANGELOG.md) and the [specification (Korean)](docs/spec.md).

## License

[MIT](LICENSE) © 2026 hluuy
